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
  matches(selector) {
    if (selector === ':focus-visible') return true;
    return this._matches(selector);
  }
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
  tabA._closest = (sel) => (sel === '[data-kiln-tabs]' ? group : sel === '[role="tab"][data-kiln-tab]' ? tabA : null);

  const tabB = new FakeElement('button');
  tabB.dataset = { kilnTab: 'b' };
  tabB.className = 'kiln-tabs__tab';
  tabB.setAttribute('aria-selected', 'false');
  tabB._closest = (sel) => (sel === '[data-kiln-tabs]' ? group : sel === '[role="tab"][data-kiln-tab]' ? tabB : null);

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

  group._qs = (sel) => (sel.includes('.kiln-tabs__list') ? list : null);
  group._qsa = (sel) => {
    if (sel === '[data-kiln-tabs]') return [];
    if (sel.includes('.kiln-tabs__list')) return [list];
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

  const clickTab = (el) => {
    const ev = new Event('click');
    Object.defineProperty(ev, 'target', { value: el });
    list.dispatchEvent(ev);
  };

  clickTab(tabB);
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

  clickTab(tabB);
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

  const htmlEl = new FakeElement('html');
  htmlEl.setAttribute('lang', 'zh-CN');
  const fakeDoc = new EventTarget();
  Object.assign(fakeDoc, {
    readyState: 'loading',
    currentScript: null,
    activeElement: null,
    body: new FakeElement('body'),
    documentElement: htmlEl,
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

  for (const file of ['index.html', 'docs.html']) {
    const pageHtml = fs.readFileSync(path.join(rootDir, file), 'utf8');
    assert.doesNotMatch(pageHtml, /kiln-ui-wp(\.min)?\.css/, `${file} must not load kiln-ui-wp.css`);
    assert.doesNotMatch(pageHtml, /kiln-toast--(?:info|success|warning|danger)/, `${file} must not use internal .kiln-toast--* classes`);
    assert.doesNotMatch(pageHtml, /kiln-modal__dialog--(?:sm|wide)/, `${file} must not use removed modal dialog size classes`);
  }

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
function matchSimplePart(el, part, scopeEl = null) {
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
    } else if (rem.startsWith(':scope')) {
      if (scopeEl && el !== scopeEl) return false;
      rem = rem.slice(':scope'.length);
    } else if (rem.startsWith(':disabled')) {
      if (!el.disabled && !el.hasAttribute('disabled')) return false;
      rem = rem.slice(':disabled'.length);
    } else if (rem.startsWith(':not(')) {
      const notMatch = /^:not\(([^)]+)\)/.exec(rem);
      if (!notMatch) return false;
      if (matchSimplePart(el, notMatch[1], scopeEl)) return false;
      rem = rem.slice(notMatch[0].length);
    } else {
      return false;
    }
  }
  return true;
}

function matchSelector(el, selector, scopeEl = null) {
  return String(selector || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .some((branch) => {
      const parts = branch.replace(/>/g, ' > ').split(/\s+/).filter(Boolean);
      if (!parts.length) return false;
      if (!matchSimplePart(el, parts[parts.length - 1], scopeEl)) return false;
      let cur = el.parentNode;
      for (let i = parts.length - 2; i >= 0; i -= 1) {
        if (parts[i] === '>') {
          i -= 1;
          if (i < 0 || !cur || !cur.tagName || !matchSimplePart(cur, parts[i], scopeEl)) return false;
          cur = cur.parentNode;
          continue;
        }
        while (cur && cur.tagName && !matchSimplePart(cur, parts[i], scopeEl)) {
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
    this.nodeType = 1;
    this.id = '';
    this.name = '';
    this.value = '';
    this.defaultValue = '';
    this.type = '';
    this.checked = false;
    this.defaultChecked = false;
    this.selected = false;
    this.defaultSelected = false;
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

  get childNodes() {
    return this.children;
  }
  get firstElementChild() {
    return this.children[0] || null;
  }
  get parentElement() {
    return this.parentNode && this.parentNode.tagName ? this.parentNode : null;
  }
  get form() {
    return this.closest('form');
  }
  get elements() {
    return this.tagName === 'FORM' ? this.querySelectorAll('input, select, textarea, button') : undefined;
  }
  get options() {
    if (this._options !== undefined) return this._options;
    return this.tagName === 'SELECT' ? this.querySelectorAll('option') : undefined;
  }
  set options(v) {
    this._options = v;
  }
  get selectedOptions() {
    if (this._selectedOptions !== undefined) return this._selectedOptions;
    if (this.tagName !== 'SELECT') return undefined;
    const opts = this.options;
    const bySelected = opts.filter((o) => o.selected);
    if (bySelected.length) return this.multiple ? bySelected : [bySelected[0]];
    if (this.value) {
      const byVal = opts.find((o) => (o.value || o.getAttribute('value') || '') === this.value);
      if (byVal) return [byVal];
    }
    return opts[0] ? [opts[0]] : [];
  }
  set selectedOptions(v) {
    this._selectedOptions = v;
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
    if (name === 'class') {
      this.classList = makeClassList(String(value || '').split(/\s+/).filter(Boolean));
    }
    if (name === 'id') this.id = String(value);
    if (name === 'name') this.name = String(value);
    if (name === 'type') this.type = String(value);
    if (name === 'disabled') this.disabled = true;
    if (name === 'checked') {
      this.checked = true;
      this.defaultChecked = true;
    }
    if (name === 'selected') {
      this.selected = true;
      this.defaultSelected = true;
    }
    if (name === 'value' && !this._dirtyVal) {
      this.value = String(value);
      this.defaultValue = String(value);
    }
  }

  removeAttribute(name) {
    super.removeAttribute(name);
    if (name === 'class') this.classList = makeClassList();
    if (name === 'disabled') this.disabled = false;
    if (name === 'selected') this.selected = false;
  }

  reset() {
    if (this.tagName !== 'FORM') return;
    this.querySelectorAll('input, select, textarea').forEach((el) => {
      if (el.tagName === 'SELECT') {
        const opts = el.options || [];
        opts.forEach((o) => { o.selected = Boolean(o.defaultSelected); });
        const def = opts.find((o) => o.defaultSelected) || opts[0];
        el.value = def ? (def.value || def.getAttribute('value') || '') : '';
      } else {
        if (el.defaultValue !== undefined) el.value = el.defaultValue;
        if (el.defaultChecked !== undefined) el.checked = el.defaultChecked;
      }
    });
    this.dispatchEvent(new Event('reset', { bubbles: true, cancelable: true }));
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

  prepend(...nodes) {
    const first = this.children[0] || null;
    nodes.forEach((n) => {
      if (n && typeof n === 'object') this.insertBefore(n, first);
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
        if (matchSelector(child, selector, this)) out.push(child);
        walk(child);
      }
    };
    walk(this);
    return out;
  }

  get tabIndex() {
    return this.hasAttribute('tabindex') ? Number(this.getAttribute('tabindex')) : -1;
  }

  set tabIndex(v) {
    this.setAttribute('tabindex', String(v));
  }

  click() {
    this.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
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
    createElementNS: (_ns, tag) => {
      const el = new RichElement(tag);
      el.namespaceURI = _ns;
      if (_ns === 'http://www.w3.org/2000/svg') {
        Object.defineProperty(el, 'className', {
          configurable: true,
          get: () => ({ baseVal: el.getAttribute('class') || '' }),
        });
      }
      return el;
    },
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

  class FakeFormData {
    constructor(form) {
      this._entries = [];
      const fields = form.querySelectorAll('input, select, textarea');
      for (const el of fields) {
        if (!el.name || el.disabled) continue;
        const type = (el.type || '').toLowerCase();
        if (type === 'button' || type === 'submit' || type === 'reset') continue;
        if ((type === 'checkbox' || type === 'radio') && !el.checked) continue;
        const val = el.tagName === 'SELECT' && !el.value
          ? (el.selectedOptions?.[0]?.value ?? '')
          : String(el.value ?? '');
        this._entries.push([el.name, val]);
      }
    }
    entries() {
      return this._entries[Symbol.iterator]();
    }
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
      FormData: FakeFormData,
      URLSearchParams,
      ResizeObserver: FakeResizeObserver,
      MutationObserver: class { observe() {} disconnect() {} },
      URL,
      console,
      setTimeout: fakeSetTimeout,
      clearTimeout: fakeClearTimeout,
      queueMicrotask,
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

test('tooltip honors data-kiln-tooltip-placement="right" and flips to left near viewport right edge', () => {
  const coreSrc = fs.readFileSync(path.join(rootDir, 'src/js/00-core.js'), 'utf8');
  const tooltipSrc = fs.readFileSync(path.join(rootDir, 'src/js/07-tooltip.js'), 'utf8');
  const { doc, sandbox } = createRichSandbox();
  sandbox.window.innerWidth = 400;
  sandbox.window.innerHeight = 300;

  const railBtn = doc.createElement('button');
  railBtn.setAttribute('data-kiln-tooltip', 'Overview');
  railBtn.setAttribute('data-kiln-tooltip-placement', 'right');
  railBtn.getBoundingClientRect = () => ({ left: 12, top: 100, right: 52, bottom: 140, width: 40, height: 40 });

  const edgeBtn = doc.createElement('button');
  edgeBtn.setAttribute('data-kiln-tooltip', 'Edge item');
  edgeBtn.setAttribute('data-kiln-tooltip-placement', 'right');
  edgeBtn.getBoundingClientRect = () => ({ left: 340, top: 100, right: 380, bottom: 140, width: 40, height: 40 });

  doc.body.appendChild(railBtn);
  doc.body.appendChild(edgeBtn);

  const api = vm.runInNewContext(`${coreSrc}\n${tooltipSrc}\n({ initAll });`, sandbox);
  api.initAll(doc);

  const focusRail = new Event('focusin');
  Object.defineProperty(focusRail, 'target', { value: railBtn });
  doc.dispatchEvent(focusRail);
  const tip = doc.getElementById('kiln-tooltip-layer');
  tip.getBoundingClientRect = () => ({ width: 100, height: 28, left: 0, top: 0, right: 100, bottom: 28 });

  // Re-trigger focusin now that tip reports real dimensions
  doc.dispatchEvent(new Event('focusout'));
  const focusRail2 = new Event('focusin');
  Object.defineProperty(focusRail2, 'target', { value: railBtn });
  doc.dispatchEvent(focusRail2);
  assert.equal(tip.getAttribute('data-placement'), 'right');
  assert.equal(tip.style.left, '60px'); // 52 + 8
  assert.equal(tip.style.top, '106px'); // 100 + (40 - 28) / 2

  const focusEdge = new Event('focusin');
  Object.defineProperty(focusEdge, 'target', { value: edgeBtn });
  doc.dispatchEvent(focusEdge);
  assert.equal(tip.getAttribute('data-placement'), 'left');
  assert.equal(tip.style.left, '232px'); // 340 - 100 - 8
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
  doc.documentElement.setAttribute('lang', 'zh-CN');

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

test('i18n locale preset covers all keys in English, formats DateRange title, and translates MediaPicker errors', () => {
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

  const enRoot = mk('div', { class: 'kiln-admin', id: 'en-root' });
  const zhRoot = mk('div', { class: 'kiln-admin', id: 'zh-root' });

  const dateWrap = mk('div', { class: 'kiln-date-range', 'data-kiln-date-range': '', 'data-start': '2026-12-01', 'data-end': '2026-12-07' });
  const startIn = mk('input', { type: 'hidden', 'data-kiln-date-start': '' });
  const endIn = mk('input', { type: 'hidden', 'data-kiln-date-end': '' });
  dateWrap.append(startIn, endIn);

  const mediaPicker = mk('div', { class: 'kiln-media-picker', 'data-kiln-media-picker': '', 'data-kiln-max-mb': '2' });
  const thumb = mk('div', { class: 'kiln-media-picker__thumb' });
  const nameEl = mk('div', { class: 'kiln-media-picker__name' });
  const hintEl = mk('div', { class: 'kiln-media-picker__hint' });
  const pickBtn = mk('button', { type: 'button', 'data-kiln-media-pick': '' }, 'Select');
  const clearBtn = mk('button', { type: 'button', 'data-kiln-media-clear': '' }, 'Clear');
  mediaPicker.append(thumb, nameEl, hintEl, pickBtn, clearBtn);

  enRoot.append(dateWrap, mediaPicker);
  doc.body.append(enRoot, zhRoot);

  // RichElement does not parse HTML strings; materialize toast template children so toastApi runs end-to-end.
  const origCreateElement = doc.createElement;
  doc.createElement = (tag) => {
    const el = origCreateElement(tag);
    if (String(tag).toLowerCase() === 'div') {
      let rawHtml = '';
      Object.defineProperty(el, 'innerHTML', {
        get: () => rawHtml,
        set: (val) => {
          rawHtml = String(val || '');
          if (rawHtml.includes('kiln-toast__title')) {
            el.replaceChildren(
              mk('span', { class: 'kiln-toast__icon' }),
              mk('strong', { class: 'kiln-toast__title' }),
              mk('span', { class: 'kiln-toast__message' }),
              mk('button', { type: 'button', class: 'kiln-toast__action' }),
              mk('button', { type: 'button', class: 'kiln-toast__close' }),
              mk('span', { class: 'kiln-toast__progress' }),
            );
          }
        },
        configurable: true,
      });
    }
    return el;
  };

  doc.documentElement.setAttribute('lang', 'zh-CN');
  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;

  const zhDict = api.getI18n(zhRoot);
  api.configure({ root: enRoot, locale: 'en', i18n: { confirmLabel: 'Proceed' } });
  const enDict = api.getI18n(enRoot);

  assert.deepEqual(Object.keys(enDict).sort(), Object.keys(zhDict).sort());
  for (const [k, v] of Object.entries(enDict)) {
    assert.equal(/[\u4e00-\u9fff]/.test(v), false, `Expected no Chinese characters in enI18n.${k}: ${v}`);
  }
  assert.equal(enDict.confirmLabel, 'Proceed');
  assert.equal(api.getI18n().confirmLabel, zhDict.confirmLabel, 'Root locale override must not leak globally');
  assert.equal(api.getI18n(zhRoot).confirmLabel, zhDict.confirmLabel);

  api.init(doc);

  // DateRange renders English month heading and weekdays under enRoot
  const trigger = dateWrap.querySelector('.kiln-date-range__trigger');
  trigger.dispatchEvent(new Event('click', { bubbles: true }));
  const panel = doc.querySelector('.kiln-date-range__panel');
  assert.equal(panel.querySelector('.kiln-date-range__title').textContent, 'Dec 2026');
  assert.equal(panel.querySelector('.kiln-date-range__weekdays').children[0].textContent, 'Mo');

  // MediaPicker drop errors use enI18n keys and interpolate {max}
  const badTypeEv = new Event('drop', { bubbles: true, cancelable: true });
  badTypeEv.dataTransfer = { files: [{ type: 'application/pdf', size: 1024, name: 'doc.pdf' }] };
  mediaPicker.dispatchEvent(badTypeEv);
  const toastsAfterType = doc.querySelectorAll('.kiln-toast');
  assert.equal(toastsAfterType.some((t) => t.textContent.includes(enDict.mediaInvalidType)), true);

  api.toast.clear();
  const tooLargeEv = new Event('drop', { bubbles: true, cancelable: true });
  tooLargeEv.dataTransfer = { files: [{ type: 'image/png', size: 3 * 1024 * 1024, name: 'huge.png' }] };
  mediaPicker.dispatchEvent(tooLargeEv);
  const toastsAfterSize = doc.querySelectorAll('.kiln-toast');
  assert.equal(toastsAfterSize.some((t) => t.textContent.includes('Image exceeds the 2 MB limit')), true);
});

test('Command palette shares ref-counted scroll lock with Modal and restores cleanly on destroy(root)', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { doc, win, sandbox } = createRichSandbox();
  doc.body.style.paddingRight = '';
  win.getComputedStyle = () => ({ paddingRight: '0px', getPropertyValue: () => '' });
  doc.documentElement.getBoundingClientRect = () => ({
    width: doc.documentElement.classList.contains('kiln-modal-open') ? 1920 : 1905,
  });

  const mk = (tag, attrs = {}, text = '') => {
    const el = doc.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    });
    if (text) el.textContent = text;
    return el;
  };

  const root = mk('div', { class: 'kiln-admin' });
  const modal = mk('div', { class: 'kiln-modal', id: 'm-lock', 'data-kiln-modal': '' });
  const cmd = mk('div', { class: 'kiln-command', id: 'cmd-lock', 'data-kiln-command': 'default', 'aria-hidden': 'true' });
  cmd.hidden = true;
  const input = mk('input', { type: 'search', class: 'kiln-command__input', 'data-kiln-command-input': '' });
  cmd.appendChild(input);
  root.append(modal, cmd);
  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  // Standalone Command locks scroll and compensates scrollbar width
  api.command.open('cmd-lock');
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), true);
  assert.equal(doc.body.style.paddingRight, '15px');
  api.command.close();
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), false);
  assert.equal(doc.body.style.paddingRight, '');

  // Nested Modal + Command keeps scroll locked until both close
  api.modal.open('m-lock');
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), true);
  api.command.open('cmd-lock');
  api.command.close();
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), true, 'Closing Command must not unlock scroll while Modal is open');
  assert.equal(doc.body.style.paddingRight, '15px');
  api.modal.close();
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), false);
  assert.equal(doc.body.style.paddingRight, '');

  // destroy(root) closes open Command in portal, unlocks scroll, and moves panel back into root
  api.command.open('cmd-lock');
  assert.equal(cmd.parentNode?.classList.contains('kiln-portal'), true);
  api.destroy(root);
  assert.equal(cmd.hidden, true);
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), false);
  assert.equal(doc.body.style.paddingRight, '');
  assert.equal(cmd.parentNode, root);
});

test('KilnUI.loading supports brand config, safe URL fallback, update, contained mode, shared scroll lock, and destroy cleanup', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { doc, win, sandbox } = createRichSandbox();
  doc.documentElement.setAttribute('lang', 'zh-CN');
  doc.body.style.paddingRight = '';
  win.getComputedStyle = () => ({ paddingRight: '0px', position: 'static', getPropertyValue: () => '' });
  doc.documentElement.getBoundingClientRect = () => ({
    width: doc.documentElement.classList.contains('kiln-modal-open') ? 1920 : 1905,
  });

  const mk = (tag, attrs = {}, text = '') => {
    const el = doc.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    });
    if (text) el.textContent = text;
    return el;
  };

  const rootA = mk('div', { class: 'kiln-admin', id: 'root-a' });
  const rootB = mk('div', { class: 'kiln-admin', id: 'root-b' });
  const modal = mk('div', { class: 'kiln-modal', id: 'm-loading', 'data-kiln-modal': '' });
  const panel = mk('div', { id: 'contained-host' });
  rootA.append(modal, panel);
  doc.body.append(rootA, rootB);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  // Global & per-root brand isolation
  api.configure({ brand: { logo: 'https://example.com/global.svg', name: 'Global' } });
  api.configure({ root: rootA, brand: { logo: '/assets/root-a.svg', name: 'Root A', card: true } });

  // show() reads per-root brand logo/card/name and locks scroll
  const screenA = api.loading.show({ root: rootA, text: '打开中…', hint: '同步配置', backdrop: true });
  assert.equal(api.loading.isVisible(), true);
  assert.equal(screenA.classList.contains('kiln-loading-screen--backdrop'), true);
  assert.equal(screenA.querySelector('.kiln-loading-screen__brand').classList.contains('kiln-loading-screen__brand--card'), true);
  assert.equal(screenA.querySelector('img').getAttribute('src'), '/assets/root-a.svg');
  assert.equal(screenA.querySelector('img').getAttribute('alt'), 'Root A');
  assert.ok(screenA.querySelector('.kiln-loading-screen__bar'));
  assert.equal(screenA.querySelector('.kiln-loading-screen__text').textContent, '打开中…');
  assert.equal(screenA.querySelector('.kiln-loading-screen__hint').textContent, '同步配置');
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), true);
  assert.equal(doc.body.style.paddingRight, '15px');

  // rootB falls back to global brand
  const screenB = api.loading.show({ root: rootB, bar: false });
  assert.equal(screenB.querySelector('img').getAttribute('src'), 'https://example.com/global.svg');
  assert.equal(screenB.querySelector('.kiln-loading-screen__bar'), null);
  assert.equal(screenB.querySelector('.kiln-loading-screen__text').textContent, '正在加载…');

  // update() mutates text, hint, and logo in place
  assert.equal(api.loading.update({ text: '即将完成…', hint: '还剩 1 步', bar: true }), true);
  assert.equal(screenB.querySelector('.kiln-loading-screen__text').textContent, '即将完成…');
  assert.equal(screenB.querySelector('.kiln-loading-screen__hint').textContent, '还剩 1 步');
  assert.ok(screenB.querySelector('.kiln-loading-screen__bar'));

  // Explicit logo: false falls back to .kiln-spinner--lg
  api.loading.update({ logo: false });
  assert.equal(screenB.querySelector('img'), null);
  assert.ok(screenB.querySelector('.kiln-spinner--lg'));

  // Unsafe URL protocol is blocked and falls back to .kiln-spinner--lg
  api.loading.show({ root: rootA, logo: 'javascript:alert(1)', text: '安全降级' });
  const safeScreen = doc.querySelector('.kiln-loading-screen');
  assert.equal(safeScreen.querySelector('img'), null);
  assert.ok(safeScreen.querySelector('.kiln-spinner--lg'));

  // Shared scroll lock with Modal: hiding loading does not unlock while Modal is open
  api.modal.open('m-loading');
  api.loading.hide(true);
  assert.equal(api.loading.isVisible(), false);
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), true);
  api.modal.close();
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), false);
  assert.equal(doc.body.style.paddingRight, '');

  // Contained mode mounts inside container, adds --contained, temporarily sets relative, and does not lock body scroll
  const contained = api.loading.show({ container: panel, text: '区段加载中…' });
  assert.equal(contained.parentNode, panel);
  assert.equal(contained.classList.contains('kiln-loading-screen--contained'), true);
  assert.equal(panel.style.position, 'relative');
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), false);

  // destroy(rootA) tears down active loading belonging to rootA and restores container position
  api.destroy(rootA);
  assert.equal(api.loading.isVisible(), false);
  assert.equal(panel.style.position, '');
  assert.equal(api.loading.update({ text: 'noop' }), false);
});

test('InputNumber, Slider, and Popconfirm handle stepping precision, live pct sync, confirm/cancel, Escape inside Modal, and destroy cleanup', async () => {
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

  const root = mk('div', { class: 'kiln-admin' });

  // InputNumber decimal precision & boundary clamping
  const numWrap = mk('div', { class: 'kiln-number', 'data-kiln-number': '' });
  const decBtn = mk('button', { type: 'button', class: 'kiln-number__btn', 'data-kiln-number-dec': '' });
  const numInput = mk('input', { type: 'number', class: 'kiln-number__input', min: '0', max: '0.3', step: '0.1', value: '0.1' });
  const incBtn = mk('button', { type: 'button', class: 'kiln-number__btn', 'data-kiln-number-inc': '' });
  numWrap.append(decBtn, numInput, incBtn);

  // Slider live pct & value suffix
  const sliderWrap = mk('div', { class: 'kiln-slider', 'data-kiln-slider': '', 'data-kiln-slider-suffix': '%' });
  const sliderOut = mk('span', { class: 'kiln-slider__value', 'data-kiln-slider-value': '' });
  const sliderInput = mk('input', { type: 'range', class: 'kiln-slider__input', min: '0', max: '100', value: '25' });
  sliderWrap.append(sliderOut, sliderInput);

  // Popconfirm trigger (standalone + inside modal)
  const trigger = mk('button', {
    type: 'button',
    'data-kiln-popconfirm': '删除记录？',
    'data-kiln-popconfirm-desc': '不可恢复',
    'data-kiln-popconfirm-confirm': '确认删除',
    'data-kiln-popconfirm-danger': '',
  });
  const modal = mk('div', { class: 'kiln-modal', id: 'm-pc', 'data-kiln-modal': '' });
  const modalTrigger = mk('button', { type: 'button' }, 'Modal Pop');
  modal.appendChild(modalTrigger);

  root.append(numWrap, sliderWrap, trigger, modal);
  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  // InputNumber: 0.1 + 0.1 + 0.1 === 0.3 (no floating drift), then incBtn disables at max
  incBtn.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(numInput.value, '0.2');
  incBtn.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(numInput.value, '0.3');
  assert.equal(incBtn.disabled, true);
  assert.equal(decBtn.disabled, false);
  decBtn.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(numInput.value, '0.2');
  assert.equal(incBtn.disabled, false);

  // Slider: initial + live input update
  const readPct = () => typeof sliderInput.style.getPropertyValue === 'function'
    ? sliderInput.style.getPropertyValue('--kiln-slider-pct')
    : sliderInput.style._props?.get('--kiln-slider-pct');
  assert.equal(readPct(), '25%');
  assert.equal(sliderOut.textContent, '25%');
  sliderInput.value = '80';
  sliderInput.dispatchEvent(new Event('input', { bubbles: true }));
  assert.equal(readPct(), '80%');
  assert.equal(sliderOut.textContent, '80%');

  // Popconfirm imperative: confirm resolves true
  const pOk = api.popconfirm(trigger, { title: 'Confirm?', danger: true });
  const pcPanel = doc.querySelector('.kiln-popconfirm');
  assert.ok(pcPanel && !pcPanel.hidden);
  const pcButtons = pcPanel.querySelectorAll('button');
  assert.equal(pcButtons.length, 2);
  pcButtons[1].dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(await pOk, true);

  // Popconfirm declarative: emits kiln:popconfirm-confirm
  let confirmedCount = 0;
  root.addEventListener('kiln:popconfirm-confirm', () => { confirmedCount += 1; });
  trigger.dispatchEvent(new Event('click', { bubbles: true }));
  pcPanel.querySelectorAll('button')[1].dispatchEvent(new Event('click', { bubbles: true }));
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(confirmedCount, 1);

  // Popconfirm standalone Escape (no Modal open) closes and resolves false
  const pStandaloneEsc = api.popconfirm(trigger, { title: 'Standalone?' });
  const escStandalone = new Event('keydown', { bubbles: true, cancelable: true });
  escStandalone.key = 'Escape';
  doc.dispatchEvent(escStandalone);
  assert.equal(await pStandaloneEsc, false);
  assert.equal(escStandalone.defaultPrevented, true);

  // Nested in Modal: Escape closes only Popconfirm, leaving Modal open
  api.modal.open('m-pc');
  const pEsc = api.popconfirm(modalTrigger, { title: 'Nested?' });
  const escEv = new Event('keydown', { bubbles: true, cancelable: true });
  escEv.key = 'Escape';
  doc.dispatchEvent(escEv);
  assert.equal(await pEsc, false);
  assert.equal(api.modal.getActive(), modal);

  // destroy(root) settles active popconfirm as false
  const pDestroy = api.popconfirm(modalTrigger, { title: 'Destroy me?' });
  api.destroy(root);
  assert.equal(await pDestroy, false);
});

test('KilnUI OTP input supports numeric/alphanumeric sanitization, paste, backspace, events, and form reset', async () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { sandbox, doc, win, flushTimers } = createRichSandbox();
  const mk = (tag, attrs = {}) => {
    const el = doc.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    });
    return el;
  };

  const root = mk('div', { class: 'kiln-admin' });
  const form = mk('form');
  const numOtp = mk('div', { class: 'kiln-otp', 'data-kiln-otp': '', 'data-kiln-otp-mode': 'numeric' });
  const numHidden = mk('input', { type: 'hidden', name: 'code', 'data-kiln-otp-value': '' });
  const numCells = Array.from({ length: 6 }, () => mk('input', { type: 'text', class: 'kiln-otp__cell', maxlength: '1' }));
  numOtp.append(numHidden, ...numCells);

  const alphaOtp = mk('div', { class: 'kiln-otp kiln-otp--sm', 'data-kiln-otp': '', 'data-kiln-otp-mode': 'alphanumeric' });
  const alphaHidden = mk('input', { type: 'hidden', name: 'invite', 'data-kiln-otp-value': '' });
  const alphaCells = Array.from({ length: 4 }, () => mk('input', { type: 'text', class: 'kiln-otp__cell', maxlength: '1' }));
  alphaOtp.append(alphaHidden, ...alphaCells);

  form.append(numOtp, alphaOtp);
  root.appendChild(form);
  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  win.KilnUI.init(doc);
  // Idempotent re-init must not duplicate listeners
  win.KilnUI.init(doc);

  let changes = 0;
  let completedVal = null;
  let hiddenChanges = 0;
  numOtp.addEventListener('kiln:otp-change', () => { changes += 1; });
  numOtp.addEventListener('kiln:otp-complete', (e) => { completedVal = e.detail.value; });
  numHidden.addEventListener('change', () => { hiddenChanges += 1; });

  // Single char input filters non-digits and syncs hidden value
  numCells[0].value = 'a';
  numCells[0].dispatchEvent(new Event('input', { bubbles: true }));
  assert.equal(numCells[0].value, '');
  assert.equal(numHidden.value, '');

  numCells[0].value = '9';
  numCells[0].dispatchEvent(new Event('input', { bubbles: true }));
  assert.equal(numHidden.value, '9');
  assert.equal(hiddenChanges, 2);

  // Paste with separators distributes across all cells and triggers kiln:otp-complete
  const pasteEv = new Event('paste', { bubbles: true, cancelable: true });
  pasteEv.clipboardData = { getData: () => '123-456' };
  numCells[2].dispatchEvent(pasteEv);
  assert.equal(numHidden.value, '123456');
  assert.equal(completedVal, '123456');
  assert.equal(numCells.map((c) => c.value).join(''), '123456');

  // Backspace clears current cell then previous when empty
  numOtp.classList.add('is-invalid');
  const bs1 = new Event('keydown', { bubbles: true, cancelable: true });
  bs1.key = 'Backspace';
  numCells[5].dispatchEvent(bs1);
  assert.equal(numCells[5].value, '');
  assert.equal(numHidden.value, '12345');
  assert.equal(numOtp.classList.contains('is-invalid'), false);

  const bs2 = new Event('keydown', { bubbles: true, cancelable: true });
  bs2.key = 'Backspace';
  numCells[5].dispatchEvent(bs2);
  assert.equal(numCells[4].value, '');
  assert.equal(numHidden.value, '1234');

  // Alphanumeric mode uppercases and strips symbols
  const alphaPaste = new Event('paste', { bubbles: true, cancelable: true });
  alphaPaste.clipboardData = { getData: () => 'ab-9z!' };
  alphaCells[0].dispatchEvent(alphaPaste);
  assert.equal(alphaHidden.value, 'AB9Z');

  // Form reset clears state and syncs hidden value
  numCells.forEach((c) => { c.value = ''; });
  numOtp.classList.add('is-valid');
  form.dispatchEvent(new Event('reset', { bubbles: true }));
  flushTimers();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(numHidden.value, '');
  assert.equal(numOtp.classList.contains('is-valid'), false);
  assert.ok(changes >= 5);
});

test('KilnUI.aiStage.mount supports light/dark themes, fallback reveal, stop callback, locale, position restore, and destroy cleanup', async () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { sandbox, doc, win, flushTimers } = createRichSandbox();
  const mk = (tag, attrs = {}, text = '') => {
    const el = doc.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    });
    if (text) el.textContent = text;
    return el;
  };
  const root = mk('div', { class: 'kiln-admin' });
  const stageContainer = mk('div', { id: 'ai-stage-box' });
  root.appendChild(stageContainer);
  doc.body.appendChild(root);

  win.getComputedStyle = (el) => ({
    position: el.style.position || 'static',
    getPropertyValue: (prop) => (prop === '--kiln-primary' ? '#3b5bdb' : ''),
  });

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  // Invalid container returns null
  assert.equal(api.aiStage.mount(null), null);

  // Default light theme + fallback (no WebGL2 in sandbox) + static -> relative
  let stopCalled = 0;
  const ctrl1 = api.aiStage.mount(stageContainer, {
    title: '正在生成首页',
    steps: ['解析结构中…'],
    onStop: () => { stopCalled += 1; },
  });
  assert.ok(ctrl1 && ctrl1.element);
  assert.equal(ctrl1.isFallback, true);
  assert.equal(ctrl1.element.classList.contains('kiln-ai-stage--light'), true);
  assert.equal(ctrl1.element.classList.contains('kiln-ai-stage--dark'), false);
  assert.equal(stageContainer.style.position, 'relative');
  assert.equal(ctrl1.element.querySelector('.kiln-ai-stage__title').textContent, '正在生成首页');
  assert.equal(ctrl1.element.querySelector('.kiln-ai-stage__pill').textContent, '解析结构中…');
  assert.ok(ctrl1.element.querySelector('.kiln-ai-stage__meta'));
  assert.ok(ctrl1.element.querySelector('.kiln-ai-stage__stop'));

  ctrl1.setTitle('已更新标题');
  ctrl1.setStep('正在校验对比度…');
  assert.equal(ctrl1.element.querySelector('.kiln-ai-stage__title').textContent, '已更新标题');
  assert.equal(ctrl1.element.querySelector('.kiln-ai-stage__pill').textContent, '正在校验对比度…');

  // Re-mount replaces previous stage cleanly
  const ctrl2 = api.aiStage.mount(stageContainer, { theme: 'dark', elapsed: false, palette: 'brand' });
  assert.equal(ctrl1.element.isConnected, false);
  assert.equal(ctrl2.element.classList.contains('kiln-ai-stage--dark'), true);
  assert.equal(ctrl2.element.querySelector('.kiln-ai-stage__meta'), null);
  assert.equal(ctrl2.element.querySelector('.kiln-ai-stage__stop'), null);

  // reveal(cb) fires callback in fallback mode and removes overlay after fade
  let revealed = 0;
  ctrl2.reveal(() => { revealed += 1; });
  assert.equal(revealed, 1);
  assert.equal(ctrl2.element.classList.contains('is-leaving'), true);
  flushTimers(460);
  assert.equal(ctrl2.element.isConnected, false);
  assert.equal(stageContainer.style.position, '');

  // onStop button triggers stop + callback
  const ctrl3 = api.aiStage.mount(stageContainer, {
    onStop: () => { stopCalled += 1; },
  });
  ctrl3.element.querySelector('.kiln-ai-stage__stop').dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(stopCalled, 1);
  assert.equal(ctrl3.element.classList.contains('is-leaving'), true);
  ctrl3.destroy();
  assert.equal(ctrl3.element.isConnected, false);

  // English locale defaults + destroy(root) auto cleanup
  api.configure({ root, locale: 'en' });
  const ctrlEn = api.aiStage.mount(stageContainer, { root, onStop: () => {} });
  assert.equal(ctrlEn.element.querySelector('.kiln-ai-stage__title').textContent, 'AI is building…');
  assert.equal(ctrlEn.element.querySelector('.kiln-ai-stage__pill').textContent, 'Analyzing structure and layout…');
  assert.equal(ctrlEn.element.querySelector('.kiln-ai-stage__stop').textContent, 'Stop');
  api.destroy(root);
  assert.equal(ctrlEn.element.isConnected, false);
  assert.equal(stageContainer.style.position, '');
});

test('KilnUI.aiStream handles thinking shimmer, cross-chunk bold/heading/list parsing, completion, flush, and destroy cleanup', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { sandbox, doc, win, flushTimers } = createRichSandbox();
  // Force synchronous drain path in headless sandbox by omitting rAF
  delete win.requestAnimationFrame;
  if (typeof doc.createTextNode !== 'function') {
    doc.createTextNode = (text) => ({
      nodeType: 3,
      tagName: '',
      textContent: String(text),
      children: [],
      childNodes: [],
      classList: { contains: () => false },
      getAttribute: () => null,
      remove() { this.parentNode?.removeChild?.(this); },
    });
  }

  const mk = (tag, attrs = {}) => {
    const el = doc.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    });
    return el;
  };
  const root = mk('div', { class: 'kiln-admin' });
  const box = mk('div', { id: 'stream-box' });
  root.appendChild(box);
  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  assert.equal(api.aiStream(null), null);

  let completedCount = 0;
  const stream = api.aiStream(box, {
    cursor: 'dot',
    thinking: '思考中…',
    onComplete: () => { completedCount += 1; },
  });
  assert.ok(box.classList.contains('kiln-ai-stream'));
  assert.equal(stream.isStreaming(), true);
  assert.equal(box.querySelector('.kiln-ai-shimmer').textContent, '思考中…');

  // Cross-chunk heading, bold, inline code, and list items (never leak raw ###, **, or backticks)
  stream.push('#');
  stream.push('## 核心结论\n');
  stream.push('增长 *');
  stream.push('*18.4%*');
  stream.push('*，变量 `');
  stream.push('--kiln*primary`。\n- **要点一**：内容\n- 要点二');
  stream.end();
  flushTimers(300);

  assert.equal(completedCount, 1);
  assert.equal(stream.isStreaming(), false);
  assert.equal(box.querySelector('.kiln-ai-shimmer'), null);
  assert.equal(box.querySelector('.kiln-ai-cursor'), null);
  assert.equal(box.querySelector('h4').textContent, '核心结论');
  const strongs = box.querySelectorAll('strong').map((el) => el.textContent);
  assert.deepEqual(strongs, ['18.4%', '要点一']);
  const codes = box.querySelectorAll('code').map((el) => el.textContent);
  assert.deepEqual(codes, ['--kiln*primary']);
  const lis = box.querySelectorAll('li').map((el) => el.textContent);
  assert.deepEqual(lis, ['要点一：内容', '要点二']);
  assert.equal(box.textContent.includes('**'), false);
  assert.equal(box.textContent.includes('###'), false);
  assert.equal(box.textContent.includes('`'), false);

  // flush() completes synchronously and destroy(root) detaches cleanly
  const stream2 = api.aiStream(box, { cursor: 'bar' });
  stream2.clear();
  stream2.push('直接完成');
  stream2.flush();
  assert.equal(box.textContent, '直接完成');
  assert.equal(box.querySelector('.kiln-ai-cursor'), null);
  api.destroy(root);
  assert.equal(stream2.isStreaming(), false);
});

test('aiStream handles literal single asterisk, triple-backtick fences, end()+repush recovery, and destroy cleanup', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { sandbox, doc, win, flushTimers } = createRichSandbox();
  delete win.requestAnimationFrame;
  if (typeof doc.createTextNode !== 'function') {
    doc.createTextNode = (text) => ({
      nodeType: 3,
      tagName: '',
      textContent: String(text),
      children: [],
      childNodes: [],
      classList: { contains: () => false },
      getAttribute: () => null,
      remove() { this.parentNode?.removeChild?.(this); },
    });
  }
  const root = doc.createElement('div');
  root.className = 'kiln-admin';
  const box = doc.createElement('div');
  root.appendChild(box);
  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  let doneCount = 0;
  const s = api.aiStream(box, {
    cursor: 'dot',
    onComplete: () => { doneCount += 1; },
  });
  s.push('价格 * 2 = 10\n```\nconst a = 1;\n```\n结束');
  s.end();
  // Push again during the 220ms trailing doneTimer window
  flushTimers(80);
  s.push(' · 续写内容');
  s.end();
  flushTimers(320);

  assert.equal(box.textContent.includes('价格 * 2 = 10'), true);
  assert.equal(box.textContent.includes('续写内容'), true);
  assert.equal(box.querySelectorAll('code').filter((c) => c.textContent === '').length, 0, 'Must never emit empty <code> for triple backticks');
  assert.equal(doneCount, 1);

  const s2 = api.aiStream(box, { cursor: 'bar' });
  s2.push('测试清理');
  s2.destroy();
  assert.equal(box.querySelector('.kiln-ai-cursor'), null);
  assert.equal(box.querySelectorAll('.kiln-ai-reveal').length, 0);
});

test('aiStage reveal+stop race prevents double callback, brand fallback sets is-brand, and siblings receive inert', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { sandbox, doc, win, flushTimers } = createRichSandbox();
  const root = doc.createElement('div');
  root.className = 'kiln-admin';
  const container = doc.createElement('div');
  const sibling = doc.createElement('button');
  sibling.textContent = '背景按钮';
  container.appendChild(sibling);
  root.appendChild(container);
  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  let stopCount = 0;
  let revealed = 0;
  const ctrl = api.aiStage.mount(container, {
    theme: 'light',
    palette: 'brand',
    forceFallback: true,
    onStop: () => { stopCount += 1; },
  });
  assert.equal(ctrl.element.classList.contains('is-brand'), true);
  assert.equal(sibling.hasAttribute('inert'), true, 'Siblings must be inert while aiStage is active');

  ctrl.reveal(() => { revealed += 1; });
  ctrl.stop();
  ctrl.stop();
  flushTimers(500);
  assert.equal(revealed, 1);
  assert.equal(stopCount, 0, 'Stopping after reveal must not fire onStop');
  assert.equal(sibling.hasAttribute('inert'), false, 'inert must be restored after destroy');
});

test('modal lifts stacked confirm to portal top, toast ignores late update after dismiss, and both avoid innerHTML aria-label XSS', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { sandbox, doc, win, flushTimers } = createRichSandbox();
  const mk = (tag, attrs = {}) => {
    const el = doc.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    });
    return el;
  };
  const origCreateElement = doc.createElement;
  doc.createElement = (tag) => {
    const el = origCreateElement(tag);
    if (String(tag).toLowerCase() === 'div') {
      let rawHtml = '';
      Object.defineProperty(el, 'innerHTML', {
        get: () => rawHtml,
        set: (val) => {
          rawHtml = String(val || '');
          if (rawHtml.includes('kiln-toast__title')) {
            el.replaceChildren(
              mk('span', { class: 'kiln-toast__icon' }),
              mk('strong', { class: 'kiln-toast__title' }),
              mk('span', { class: 'kiln-toast__message' }),
              mk('button', { type: 'button', class: 'kiln-toast__action' }),
              mk('button', { type: 'button', class: 'kiln-toast__close' }),
              mk('span', { class: 'kiln-toast__progress' }),
            );
          } else if (rawHtml.includes('kiln-modal__dialog')) {
            const closeBtn = mk('button', { type: 'button', class: 'kiln-modal__close', 'data-kiln-modal-close': '', 'data-confirm-close': '' });
            const title = mk('h2', { class: 'kiln-modal__title', id: 'kiln-confirm-title', 'data-confirm-title': '' });
            const icon = mk('span', { class: 'kiln-confirm__icon', 'data-confirm-icon': '' });
            const body = mk('div', { class: 'kiln-confirm__body', id: 'kiln-confirm-body', 'data-confirm-body': '' });
            const desc = mk('p', { class: 'kiln-confirm__description', id: 'kiln-confirm-description', 'data-confirm-description': '' });
            const details = mk('ul', { class: 'kiln-confirm__details', 'data-confirm-details': '' });
            const verif = mk('label', { class: 'kiln-field kiln-confirm__verification', 'data-confirm-verification': '' });
            verif.appendChild(mk('span', { class: 'kiln-label', 'data-confirm-verification-label': '' }));
            verif.appendChild(mk('input', { class: 'kiln-input', type: 'text' }));
            const cancelBtn = mk('button', { type: 'button', class: 'kiln-btn kiln-btn--secondary', 'data-confirm-cancel': '' });
            const okBtn = mk('button', { type: 'button', class: 'kiln-btn kiln-btn--primary', 'data-confirm-submit': '' });
            const dialog = mk('div', { class: 'kiln-modal__dialog' });
            dialog.appendChild(icon);
            dialog.appendChild(title);
            dialog.appendChild(closeBtn);
            dialog.appendChild(body);
            dialog.appendChild(desc);
            dialog.appendChild(details);
            dialog.appendChild(verif);
            dialog.appendChild(cancelBtn);
            dialog.appendChild(okBtn);
            el.replaceChildren(dialog);
          }
        },
        configurable: true,
      });
    }
    return el;
  };

  const root = doc.createElement('div');
  root.className = 'kiln-admin';
  const modalA = doc.createElement('div');
  modalA.setAttribute('id', 'm-a');
  modalA.setAttribute('data-kiln-modal', '');
  modalA.hidden = true;
  const dialogA = doc.createElement('div');
  dialogA.className = 'kiln-modal__dialog';
  modalA.appendChild(dialogA);
  root.appendChild(modalA);
  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  // Toast close aria-label XSS safety & dismissedIds guard
  api.configure({
    locale: 'en',
    i18n: { closeNotification: 'Close" onclick="alert(1)', closeDialog: 'Close" onclick="alert(1)' },
  });
  api.toast.show({ id: 'job-1', type: 'info', title: 'Processing', duration: 0 });
  const portal = doc.body.querySelector('.kiln-portal');
  const closeBtn = portal.querySelector('.kiln-toast__close');
  assert.equal(closeBtn.getAttribute('onclick'), null, 'Toast close aria-label must not inject HTML attributes');
  assert.equal(closeBtn.getAttribute('aria-label'), 'Close" onclick="alert(1)');
  closeBtn.dispatchEvent(new Event('click', { bubbles: true }));
  flushTimers(260);
  api.toast.update('job-1', { type: 'success', title: 'Finished' });
  assert.equal(portal.querySelectorAll('.kiln-toast').length, 0, 'Late update after manual close must not resurrect toast');

  // Stacked confirm lifts above open modal and escapes close aria-label
  api.modal.open(modalA);
  const confirmPromise = api.confirm({ title: '确认操作？', body: '测试堆叠' });
  const modalPortal = doc.body.querySelector('[data-kiln-portal]');
  const portalChildren = modalPortal.children.filter((el) => el.hasAttribute('data-kiln-modal'));
  assert.ok(portalChildren.length >= 2, `Both modal and confirm must be inside portal (got: ${portalChildren.map((el) => el.id).join(',')})`);
  assert.equal(portalChildren[portalChildren.length - 1].id, 'kiln-confirm-dialog', 'Confirm must be lifted to end of portal');
  const confirmClose = portalChildren[portalChildren.length - 1].querySelector('[data-kiln-modal-close]');
  assert.equal(confirmClose.getAttribute('onclick'), null, 'Modal close aria-label must not inject HTML attributes');
  assert.equal(confirmClose.getAttribute('aria-label'), 'Close" onclick="alert(1)');
  confirmClose.dispatchEvent(new Event('click', { bubbles: true }));
  return confirmPromise.then((res) => {
    assert.equal(res, false);
  });
});

test('Secret empty value hides toggle, OTP guards IME and fires complete from any cell, and Repeater guards fast double-delete', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { sandbox, doc, win, flushTimers } = createRichSandbox();
  const root = doc.createElement('div');
  root.className = 'kiln-admin';

  // Secret with empty value + dataset.secretConfigured="true"
  const secretWrap = doc.createElement('div');
  secretWrap.className = 'kiln-secret';
  const secretInput = doc.createElement('input');
  secretInput.type = 'password';
  secretInput.value = '';
  secretInput.setAttribute('data-secret-configured', 'true');
  const secretToggle = doc.createElement('button');
  secretToggle.setAttribute('data-kiln-secret-toggle', '');
  secretWrap.appendChild(secretInput);
  secretWrap.appendChild(secretToggle);
  root.appendChild(secretWrap);

  // OTP 4 cells
  const otp = doc.createElement('div');
  otp.className = 'kiln-otp';
  otp.setAttribute('data-kiln-otp', '');
  const otpHidden = doc.createElement('input');
  otpHidden.type = 'hidden';
  otpHidden.setAttribute('data-kiln-otp-value', '');
  otp.appendChild(otpHidden);
  const cells = [];
  for (let i = 0; i < 4; i += 1) {
    const c = doc.createElement('input');
    c.className = 'kiln-otp__cell';
    c.value = '';
    otp.appendChild(c);
    cells.push(c);
  }
  root.appendChild(otp);

  // Repeater with min-rows=1 and 2 rows
  const rep = doc.createElement('div');
  rep.setAttribute('data-kiln-repeater', '');
  rep.setAttribute('data-min-rows', '1');
  const repList = doc.createElement('div');
  repList.className = 'kiln-repeater__list';
  const makeRow = () => {
    const row = doc.createElement('div');
    row.className = 'kiln-repeater__row';
    const del = doc.createElement('button');
    del.setAttribute('data-kiln-repeater-remove', '');
    row.appendChild(del);
    return { row, del };
  };
  const r1 = makeRow();
  const r2 = makeRow();
  repList.appendChild(r1.row);
  repList.appendChild(r2.row);
  const tpl = doc.createElement('template');
  tpl.setAttribute('data-kiln-repeater-template', '');
  rep.appendChild(repList);
  rep.appendChild(tpl);
  root.appendChild(rep);

  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  // 1. Secret toggle stays hidden when value is empty even if secretConfigured is true
  assert.equal(secretToggle.hidden, true);

  // 2. OTP firing complete when middle cell fills the last empty slot + IME ignored
  let completes = 0;
  otp.addEventListener('kiln:otp-complete', () => { completes += 1; });
  cells[0].value = '1';
  cells[2].value = '3';
  cells[3].value = '4';
  const imeEv = new Event('input', { bubbles: true });
  imeEv.isComposing = true;
  cells[1].value = '2';
  cells[1].dispatchEvent(imeEv);
  assert.equal(completes, 0, 'IME composing input must not trigger otp-complete');
  const realEv = new Event('input', { bubbles: true });
  cells[1].dispatchEvent(realEv);
  assert.equal(otpHidden.value, '1234');
  assert.equal(completes, 1, 'Filling last missing slot in middle cell must fire otp-complete');

  // 3. Repeater fast double-delete respects data-min-rows="1"
  r1.del.dispatchEvent(new Event('click', { bubbles: true }));
  r2.del.dispatchEvent(new Event('click', { bubbles: true }));
  flushTimers(300);
  assert.equal(repList.querySelectorAll('.kiln-repeater__row').length, 1, 'Must never delete below data-min-rows');
});

test('Watermark mounts with SVG fallback, updates, cleans up on destroy, and Avatar/Image handle broken images', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { sandbox, win, doc } = createRichSandbox();
  const root = doc.createElement('div');
  root.className = 'kiln-admin';

  // Watermark host (declarative)
  const wmHost = doc.createElement('div');
  wmHost.setAttribute('data-kiln-watermark', '内部资料');
  wmHost.setAttribute('data-kiln-watermark-sub', '林溪');
  root.appendChild(wmHost);

  // Avatar broken-image fallback
  const avatar = doc.createElement('span');
  avatar.className = 'kiln-avatar';
  avatar.setAttribute('data-kiln-fallback', '林');
  const avatarImg = doc.createElement('img');
  avatarImg.src = 'broken.png';
  avatarImg.complete = true;
  avatarImg.naturalWidth = 0;
  avatar.appendChild(avatarImg);
  root.appendChild(avatar);

  // Image frame broken-image fallback + lightbox skip
  const imgFrame = doc.createElement('div');
  imgFrame.className = 'kiln-image';
  imgFrame.setAttribute('data-kiln-lightbox', '');
  const frameImg = doc.createElement('img');
  frameImg.src = 'broken.jpg';
  frameImg.complete = true;
  frameImg.naturalWidth = 0;
  imgFrame.appendChild(frameImg);
  root.appendChild(imgFrame);

  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  // 1. Declarative watermark mounts layer with SVG fallback background
  const layer = wmHost.querySelector('.kiln-watermark-layer');
  assert.ok(layer, 'Watermark layer should be mounted');
  assert.match(layer.style.backgroundImage, /data:image\/svg\+xml/);
  assert.equal(wmHost.classList.contains('kiln-watermark-host'), true);

  // 2. destroy() cleans up watermark layer & host class
  api.destroy(root);
  assert.equal(wmHost.querySelector('.kiln-watermark-layer'), null);
  assert.equal(wmHost.classList.contains('kiln-watermark-host'), false);

  // 3. Imperative watermark mount/update/destroy
  const handle = api.watermark.mount(wmHost, { text: '机密A', sub: 's1' });
  const l1 = wmHost.querySelector('.kiln-watermark-layer');
  assert.ok(l1);
  assert.match(decodeURIComponent(l1.style.backgroundImage), /机密A/);
  handle.update({ text: '机密B' });
  const l2 = wmHost.querySelector('.kiln-watermark-layer');
  assert.ok(l2);
  assert.match(decodeURIComponent(l2.style.backgroundImage), /机密B/);
  handle.destroy();
  assert.equal(wmHost.querySelector('.kiln-watermark-layer'), null);

  // 4. Avatar & Image broken-image fallbacks applied
  assert.equal(avatarImg.hidden, true);
  const fbText = avatar.querySelector('[data-kiln-avatar-text]');
  assert.ok(fbText);
  assert.equal(fbText.textContent, '林');
  assert.equal(imgFrame.classList.contains('is-error'), true);
});

test('Lightbox zoom and rotate controls update transform and reset on close', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { sandbox, win, doc } = createRichSandbox();
  const root = doc.createElement('div');
  root.className = 'kiln-admin';
  doc.body.appendChild(root);

  // Build real DOM nodes for .kiln-lightbox because createRichSandbox does not parse innerHTML strings
  const origCreate = doc.createElement.bind(doc);
  let lbEl = null;
  doc.createElement = (tag) => {
    const el = origCreate(tag);
    Object.defineProperty(el, 'innerHTML', {
      configurable: true,
      get() { return this._html || ''; },
      set(val) {
        this._html = String(val);
        if (this.className === 'kiln-lightbox') {
          lbEl = this;
          this.children = [];
          const mk = (t, attrs = {}) => {
            const c = origCreate(t);
            for (const [k, v] of Object.entries(attrs)) c.setAttribute(k, v);
            return c;
          };
          const closeBtn = mk('button', { 'data-lb-close': '', class: 'kiln-lightbox__close' });
          const prevBtn = mk('button', { 'data-lb-prev': '', class: 'kiln-lightbox__nav kiln-lightbox__nav--prev' });
          const nextBtn = mk('button', { 'data-lb-next': '', class: 'kiln-lightbox__nav kiln-lightbox__nav--next' });
          const stage = mk('div', { class: 'kiln-lightbox__stage' });
          const img = mk('img', { 'data-lb-img': '', class: 'kiln-lightbox__img' });
          stage.appendChild(img);
          const bar = mk('div', { class: 'kiln-lightbox__bar' });
          bar.appendChild(mk('span', { 'data-lb-caption': '' }));
          bar.appendChild(mk('span', { 'data-lb-counter': '' }));
          const tools = mk('div', { class: 'kiln-lightbox__tools' });
          tools.appendChild(mk('button', { 'data-lb-zoom-out': '' }));
          tools.appendChild(mk('span', { 'data-lb-scale': '' }));
          tools.appendChild(mk('button', { 'data-lb-zoom-in': '' }));
          tools.appendChild(mk('button', { 'data-lb-rotate': '' }));
          tools.appendChild(mk('button', { 'data-lb-reset': '' }));
          bar.appendChild(tools);
          this.appendChild(closeBtn);
          this.appendChild(prevBtn);
          this.appendChild(stage);
          this.appendChild(nextBtn);
          this.appendChild(bar);
        }
      },
    });
    return el;
  };

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  api.lightbox.open([{ src: 'a.jpg', caption: '图 A' }, { src: 'b.jpg', caption: '图 B' }], 0, root);
  assert.ok(lbEl);
  const img = lbEl.querySelector('[data-lb-img]');
  const scaleLabel = lbEl.querySelector('[data-lb-scale]');
  const zoomIn = lbEl.querySelector('[data-lb-zoom-in]');
  const rotateBtn = lbEl.querySelector('[data-lb-rotate]');
  const resetBtn = lbEl.querySelector('[data-lb-reset]');

  zoomIn.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(scaleLabel.textContent, '125%');
  assert.match(img.style.transform, /scale\(1\.25\)/);

  rotateBtn.dispatchEvent(new Event('click', { bubbles: true }));
  assert.match(img.style.transform, /rotate\(-90deg\)/);

  resetBtn.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(scaleLabel.textContent, '100%');
  assert.match(img.style.transform, /scale\(1\) rotate\(0deg\)/);

  zoomIn.dispatchEvent(new Event('click', { bubbles: true }));
  api.lightbox.close();
  assert.equal(scaleLabel.textContent, '100%');
  assert.match(img.style.transform, /scale\(1\) rotate\(0deg\)/);
});

test('Round 2 runtime: ref-counted inert, independent fullscreen vs contained loading, and aiStream fenced code literal', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { sandbox, win, doc } = createRichSandbox();
  if (typeof doc.createTextNode !== 'function') {
    doc.createTextNode = (text) => ({
      nodeType: 3,
      tagName: '',
      textContent: String(text),
      children: [],
      childNodes: [],
      classList: { contains: () => false },
      getAttribute: () => null,
      remove() { this.parentNode?.removeChild?.(this); },
    });
  }

  const root = doc.createElement('div');
  root.className = 'kiln-admin';
  const modal = doc.createElement('div');
  modal.className = 'kiln-modal';
  modal.id = 'r2-modal';
  modal.setAttribute('data-kiln-modal', '');
  const panel = doc.createElement('div');
  panel.id = 'r2-contained';
  const streamBox = doc.createElement('div');
  streamBox.id = 'r2-stream';
  root.append(modal, panel, streamBox);
  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  // 1. Ref-counted inert across Modal + fullscreen Loading
  api.modal.open('r2-modal');
  assert.equal(root.hasAttribute('inert'), true);
  api.loading.show({ root, text: '同步中…' });
  api.loading.show({ container: panel, text: '局部加载' });
  api.loading.hide(panel);
  assert.equal(api.loading.isVisible(), true, 'Hiding contained loading must not close fullscreen loading');
  api.loading.hide(true);
  assert.equal(api.loading.isVisible(), false);
  assert.equal(root.hasAttribute('inert'), true, 'Inert must stay while modal is still open');
  api.modal.close();
  assert.equal(root.hasAttribute('inert'), false, 'Inert must clear once all owners release');

  // 2. aiStream fenced code block keeps raw text literal without <strong> parsing
  const origRaf = win.requestAnimationFrame;
  delete win.requestAnimationFrame;
  const stream = api.aiStream(streamBox, { cursor: false });
  stream.push('```js\nconst s = "**not bold**";\n```\n');
  stream.flush();
  win.requestAnimationFrame = origRaf;
  const codeEl = streamBox.querySelector('code');
  assert.ok(codeEl, 'Fenced code block must render a <code> element');
  assert.ok(codeEl.textContent.includes('**not bold**'), 'Markdown must not be parsed inside code fence');
  assert.equal(codeEl.querySelector('strong'), null, 'No <strong> element allowed inside fenced code block');
  stream.destroy();
});

test('KilnUI auto-detects locale from <html lang> and defaults to English when omitted', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const loadWithLang = (lang) => {
    const { doc, win, sandbox } = createRichSandbox();
    if (lang != null) doc.documentElement.setAttribute('lang', lang);
    const rootA = doc.createElement('div');
    rootA.className = 'kiln-admin';
    doc.body.append(rootA);
    vm.runInNewContext(bundleSrc, sandbox);
    return { api: win.KilnUI, rootA };
  };

  // Omitted lang defaults to English
  const omitted = loadWithLang(null);
  assert.equal(omitted.api.getI18n().confirmLabel, 'Confirm');
  assert.equal(omitted.api.getI18n().dateRangePresetToday, 'Today');

  // Explicit en uses English
  const en = loadWithLang('en');
  assert.equal(en.api.getI18n().confirmLabel, 'Confirm');
  en.api.configure({ locale: 'zh' });
  assert.equal(en.api.getI18n().confirmLabel, '确认');

  // Explicit zh-CN uses Chinese; per-root locale override does not leak globally
  const zh = loadWithLang('zh-CN');
  assert.equal(zh.api.getI18n().confirmLabel, '确认');
  zh.api.configure({ root: zh.rootA, locale: 'en' });
  assert.equal(zh.api.getI18n(zh.rootA).confirmLabel, 'Confirm');
  assert.equal(zh.api.getI18n().confirmLabel, '确认');
});

test('KilnUI.countUp preserves format, transitions old-to-new, respects reduced motion, and cleans up on destroy', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  let rafSeq = 0;
  let rafQueue = new Map();
  let nowMs = 0;
  let reduced = false;

  const { doc, win, sandbox } = createRichSandbox();
  sandbox.performance = { now: () => nowMs };
  sandbox.requestAnimationFrame = (cb) => {
    const id = ++rafSeq;
    rafQueue.set(id, cb);
    return id;
  };
  sandbox.cancelAnimationFrame = (id) => {
    rafQueue.delete(id);
  };
  win.matchMedia = (q) => ({ matches: reduced && q.includes('reduced-motion') });
  sandbox.matchMedia = win.matchMedia;

  const flushFrame = (ms) => {
    nowMs = ms;
    const entries = [...rafQueue.entries()];
    rafQueue.clear();
    entries.forEach(([, cb]) => cb(ms));
  };

  const root = doc.createElement('div');
  root.className = 'kiln-admin';
  const stat1 = doc.createElement('div');
  stat1.className = 'kiln-stat__value';
  stat1.setAttribute('data-kiln-countup', '400');
  stat1.textContent = '¥48,920';
  const stat2 = doc.createElement('div');
  stat2.className = 'kiln-stat__value';
  stat2.textContent = '96.4%';
  const stat3 = doc.createElement('div');
  stat3.className = 'kiln-stat__value';
  stat3.textContent = '164 ms';
  root.append(stat1, stat2, stat3);
  doc.body.append(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  // Declarative entrance started for stat1 (from 0 to ¥48,920)
  assert.ok(rafQueue.size >= 1);
  flushFrame(200);
  assert.match(stat1.textContent, /^¥[\d,]+$/);
  assert.notEqual(stat1.textContent, '¥48,920');
  flushFrame(450);
  assert.equal(stat1.textContent, '¥48,920');

  // Imperative old-to-new transition preserves decimals and suffix
  api.countUp(stat2, '98.2%', { duration: 400 });
  flushFrame(650); // +200ms (halfway)
  assert.match(stat2.textContent, /^9\d\.\d%$/);
  flushFrame(900); // complete
  assert.equal(stat2.textContent, '98.2%');

  // Supersede in-flight animation cleanly & preserve spacing in suffix
  api.countUp(stat3, '320 ms', { duration: 400 });
  flushFrame(1000);
  api.countUp(stat3, '128 ms', { duration: 400 });
  assert.equal(rafQueue.size, 1);
  flushFrame(1500);
  assert.equal(stat3.textContent, '128 ms');

  // Non-numeric target settles synchronously
  api.countUp(stat3, '--', { duration: 400 });
  assert.equal(stat3.textContent, '--');
  assert.equal(rafQueue.size, 0);

  // Reduced motion settles synchronously
  reduced = true;
  api.countUp(stat1, '¥12,345', { duration: 400 });
  assert.equal(stat1.textContent, '¥12,345');
  assert.equal(rafQueue.size, 0);

  // Destroy cancels active rAF, settles final value immediately via finish(), and clears ready flag
  reduced = false;
  api.countUp(stat1, '¥99,999', { duration: 400 });
  assert.equal(rafQueue.size, 1);
  assert.notEqual(stat1.textContent, '¥99,999');
  api.destroy(root);
  assert.equal(rafQueue.size, 0);
  assert.equal(stat1.dataset.kilnCountupReady, undefined);
  assert.equal(stat1.textContent, '¥99,999');
});

test('CSS compat invariants: vh fallbacks before dvh, backdrop-filter order, appearance: textfield, safe-area & WP guards', () => {
  const cssDir = path.join(rootDir, 'src/css');
  const files = fs.readdirSync(cssDir).filter((f) => f.endsWith('.css')).sort();

  for (const file of files) {
    const content = fs.readFileSync(path.join(cssDir, file), 'utf8');
    const lines = content.split('\n');
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i].trim();
      // Every dvh declaration must be immediately preceded by a matching vh fallback declaration on the same property
      const dvhMatch = /^([a-z-]+)\s*:\s*(.+?)\b(\d+)dvh\b/.exec(line);
      if (dvhMatch) {
        const prop = dvhMatch[1];
        const prev = (lines[i - 1] || '').trim();
        const expectedPrefix = `${prop}:`;
        assert.ok(
          prev.startsWith(expectedPrefix) && prev.includes('vh') && !prev.includes('dvh'),
          `${file}:${i + 1} missing vh fallback before "${line}" (prev: "${prev}")`,
        );
      }
      // Every -webkit-backdrop-filter must precede backdrop-filter (never follow it)
      if (/^backdrop-filter\s*:/.test(line)) {
        const prev = (lines[i - 1] || '').trim();
        assert.ok(
          prev.startsWith('-webkit-backdrop-filter:'),
          `${file}:${i + 1} backdrop-filter must be immediately preceded by -webkit-backdrop-filter (prev: "${prev}")`,
        );
      }
      // Every -moz-appearance: textfield must be paired with standard appearance: textfield
      if (/^-moz-appearance\s*:\s*textfield;/.test(line)) {
        const next = (lines[i + 1] || '').trim();
        assert.equal(
          next,
          'appearance: textfield;',
          `${file}:${i + 1} missing standard appearance: textfield after -moz-appearance: textfield`,
        );
      }
    }
  }

  const overlaysCss = fs.readFileSync(path.join(cssDir, '10-overlays.css'), 'utf8');
  assert.ok(overlaysCss.includes('.kiln-modal--full .kiln-modal__foot'), 'Missing safe-area rule for fullscreen modal footer');
  assert.match(overlaysCss, /\.kiln-popover__panel\s*\{[\s\S]*?max-height:\s*calc\(100dvh - 24px\);[\s\S]*?overflow-y:\s*auto;/);
  assert.ok(overlaysCss.includes('padding: var(--kiln-space-6) var(--kiln-space-6) calc(var(--kiln-space-6) + env(safe-area-inset-bottom, 0px));'));

  const cmdCss = fs.readFileSync(path.join(cssDir, '10b-command.css'), 'utf8');
  assert.ok(cmdCss.includes('padding-bottom: calc(var(--kiln-space-6) + env(safe-area-inset-bottom, 0px));'));

  const drCss = fs.readFileSync(path.join(cssDir, '11d-date-range.css'), 'utf8');
  assert.match(drCss, /\.kiln-date-range__panel\s*\{[\s\S]*?max-height:\s*calc\(100dvh - 24px\);[\s\S]*?overflow-y:\s*auto;/);

  const wpCss = fs.readFileSync(path.join(cssDir, '12-wp-compat.css'), 'utf8');
  assert.ok(wpCss.includes('min-height: calc(100dvh - var(--kiln-host-top));'));
  assert.ok(wpCss.includes('min-height: 100dvh;'));
  assert.ok(wpCss.includes('margin: 0;') && wpCss.includes('box-sizing: border-box;'));
  assert.ok(wpCss.includes('.kiln-btn:focus-visible'));
});

test('Scroll lock restores WebKit scroll position on final unlock and blocks standalone Command/Loading touchmove/wheel', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { doc, win, sandbox } = createRichSandbox();
  win.scrollX = 12;
  win.scrollY = 480;
  const scrollCalls = [];
  win.scrollTo = (arg1, arg2) => {
    if (typeof arg1 === 'object' && arg1) {
      scrollCalls.push(arg1);
      win.scrollX = arg1.left;
      win.scrollY = arg1.top;
    } else {
      scrollCalls.push({ left: arg1, top: arg2 });
      win.scrollX = arg1;
      win.scrollY = arg2;
    }
  };
  win.getComputedStyle = () => ({ paddingRight: '0px', position: 'static', getPropertyValue: () => '' });

  const mk = (tag, attrs = {}) => {
    const el = doc.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    });
    return el;
  };
  const root = mk('div', { class: 'kiln-admin' });
  const modal = mk('div', { class: 'kiln-modal', id: 'm-pos', 'data-kiln-modal': '' });
  const cmd = mk('div', { class: 'kiln-command', id: 'cmd-pos', 'data-kiln-command': 'default', 'aria-hidden': 'true' });
  cmd.hidden = true;
  const list = mk('div', { class: 'kiln-command__list' });
  const listItem = mk('div', { class: 'kiln-command__item' });
  list.appendChild(listItem);
  cmd.appendChild(list);
  root.append(modal, cmd);
  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  // Nested Modal -> Command -> Loading keeps scroll locked and blocks wheel on backdrop
  api.modal.open('m-pos');
  api.command.open('cmd-pos');
  api.loading.show({ root, text: 'Saving…' });
  // Simulate WebKit shifting scrollY while locked
  win.scrollY = 0;

  api.loading.hide(true);
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), true);
  assert.equal(scrollCalls.length, 0, 'Must not restore scroll before all lock owners release');

  // Close Command first (closing Modal also closes floating Command)
  api.command.close();
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), true, 'Modal still holds lock');
  api.modal.close();
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), false);
  assert.equal(scrollCalls.length, 1);
  assert.equal(scrollCalls[0].left, 12);
  assert.equal(scrollCalls[0].top, 480);

  // Standalone Command must still prevent background wheel/touchmove outside .kiln-command__list
  win.scrollY = 480;
  api.command.open('cmd-pos');
  win.scrollY = 0;
  const bgTouch = new Event('touchmove', { bubbles: true, cancelable: true });
  root.dispatchEvent(bgTouch);
  assert.equal(bgTouch.defaultPrevented, true, 'Standalone Command must block background touchmove');

  const listTouch = new Event('touchmove', { bubbles: true, cancelable: true });
  listItem.dispatchEvent(listTouch);
  assert.equal(listTouch.defaultPrevented, false, 'Command list must remain scrollable');

  // Closing final lock restores original scroll position
  api.command.close();
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), false);
  assert.equal(scrollCalls.length, 2);
  assert.equal(scrollCalls[1].left, 12);
  assert.equal(scrollCalls[1].top, 480);

  // Standalone Loading also prevents background wheel/touchmove
  api.loading.show({ root, text: 'Booting…' });
  const loadWheel = new Event('wheel', { bubbles: true, cancelable: true });
  root.dispatchEvent(loadWheel);
  assert.equal(loadWheel.defaultPrevented, true, 'Fullscreen Loading must block background wheel');
  api.loading.hide(true);
});

test('aiStage handles pre-lost WebGL2 context, setup throws, runtime webglcontextlost during reveal, and tick throws', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { sandbox, doc, win, flushTimers } = createRichSandbox();
  let nextGlFactory = () => null;
  let rafQueue = [];
  let rafId = 0;
  win.requestAnimationFrame = (fn) => {
    const id = ++rafId;
    rafQueue.push({ id, fn });
    return id;
  };
  win.cancelAnimationFrame = (id) => {
    rafQueue = rafQueue.filter((entry) => entry.id !== id);
  };
  win.getComputedStyle = () => ({ position: 'static', getPropertyValue: () => '' });

  const origCreateElement = doc.createElement.bind(doc);
  doc.createElement = (tag) => {
    const el = origCreateElement(tag);
    if (String(tag).toLowerCase() === 'canvas') {
      el.getContext = (type) => (type === 'webgl2' ? nextGlFactory(el) : null);
    }
    return el;
  };

  const root = doc.createElement('div');
  root.className = 'kiln-admin';
  const box = doc.createElement('div');
  root.appendChild(box);
  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  // 1) Pre-lost context immediately falls back
  nextGlFactory = () => ({ isContextLost: () => true });
  const c1 = api.aiStage.mount(box, { title: 'Lost' });
  assert.equal(c1.isFallback, true);
  assert.ok(c1.element.querySelector('.kiln-ai-stage__fallback'));
  c1.destroy();

  // 2) Exception thrown during shader/program setup falls back cleanly & releases GL
  let lostReleased = 0;
  nextGlFactory = () => ({
    isContextLost: () => false,
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    createShader: () => { throw new Error('driver crash'); },
    getExtension: () => ({ loseContext: () => { lostReleased += 1; } }),
  });
  const c2 = api.aiStage.mount(box, { title: 'Throw' });
  assert.equal(c2.isFallback, true);
  assert.equal(lostReleased, 1);
  assert.ok(c2.element.querySelector('.kiln-ai-stage__fallback'));
  c2.destroy();

  // 3) Valid GL context -> runtime webglcontextlost mid-reveal flips isFallback & completes callback
  const makeWorkingGl = (opts = {}) => ({
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    ARRAY_BUFFER: 3,
    STATIC_DRAW: 4,
    FLOAT: 5,
    COLOR_BUFFER_BIT: 6,
    TRIANGLES: 7,
    COMPILE_STATUS: 8,
    LINK_STATUS: 9,
    isContextLost: () => Boolean(opts.lost),
    createShader: () => ({}),
    shaderSource: () => {},
    compileShader: () => {},
    getShaderParameter: () => true,
    deleteShader: () => {},
    createProgram: () => ({}),
    attachShader: () => {},
    linkProgram: () => {},
    getProgramParameter: () => true,
    deleteProgram: () => {},
    useProgram: () => {},
    createBuffer: () => ({}),
    bindBuffer: () => {},
    bufferData: () => {},
    deleteBuffer: () => {},
    getAttribLocation: () => 0,
    enableVertexAttribArray: () => {},
    vertexAttribPointer: () => {},
    getUniformLocation: () => ({}),
    uniform3fv: () => {},
    uniform1i: () => {},
    uniform1f: () => {},
    uniform2f: () => {},
    viewport: () => {},
    clearColor: () => {},
    clear: () => { if (opts.throwOnClear) throw new Error('context lost mid-frame'); },
    drawArrays: () => {},
    getExtension: () => ({ loseContext: () => {} }),
  });

  nextGlFactory = () => makeWorkingGl();
  const c3 = api.aiStage.mount(box, { title: 'Live' });
  assert.equal(c3.isFallback, false);
  const liveCanvas = c3.element.querySelector('canvas');
  assert.ok(liveCanvas);
  let revealed = 0;
  c3.reveal(() => { revealed += 1; });
  const lossEvent = new Event('webglcontextlost', { cancelable: true });
  liveCanvas.dispatchEvent(lossEvent);
  assert.equal(lossEvent.defaultPrevented, true);
  assert.equal(c3.isFallback, true);
  assert.equal(c3.element.querySelector('canvas'), null);
  assert.ok(c3.element.querySelector('.kiln-ai-stage__fallback'));
  assert.equal(revealed, 1, 'reveal callback must still fire when context is lost mid-reveal');
  flushTimers(460);
  assert.equal(c3.element.isConnected, false);

  // 4) Draw throws during tick -> graceful fallback without throwing
  nextGlFactory = () => makeWorkingGl({ throwOnClear: true });
  const c4 = api.aiStage.mount(box, { title: 'TickThrow' });
  assert.equal(c4.isFallback, false);
  const frame = rafQueue.shift();
  assert.ok(frame);
  frame.fn(16);
  assert.equal(c4.isFallback, true);
  assert.ok(c4.element.querySelector('.kiln-ai-stage__fallback'));
  c4.destroy();
});

test('Popover and Tooltip clamp cleanly inside narrow/short viewports without overflowing past edge', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { doc, win, sandbox } = createRichSandbox();
  sandbox.Node = sandbox.Element;
  win.Node = sandbox.Element;
  win.innerWidth = 360;
  win.innerHeight = 400;
  win.matchMedia = () => ({ matches: true }); // reduced motion -> synchronous open

  const mk = (tag, attrs = {}, text = '') => {
    const el = doc.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    });
    if (text) el.textContent = text;
    return el;
  };
  const root = mk('div', { class: 'kiln-admin' });
  const pop = mk('div', { class: 'kiln-popover', 'data-kiln-popover': '' });
  const trigger = mk('button', { type: 'button', 'data-kiln-popover-trigger': '', 'data-kiln-tooltip': 'Helpful tip' }, 'Open');
  trigger.getBoundingClientRect = () => ({ left: 320, top: 360, right: 356, bottom: 392, width: 36, height: 32 });
  const panel = mk('div', { class: 'kiln-popover__panel', 'data-kiln-popover-panel': '' });
  panel.getBoundingClientRect = () => ({ left: 0, top: 0, right: 300, bottom: 180, width: 300, height: 180 });
  pop.append(trigger, panel);
  root.appendChild(pop);
  doc.body.appendChild(root);

  vm.runInNewContext(bundleSrc, sandbox);
  const api = win.KilnUI;
  api.init(doc);

  trigger.dispatchEvent(new Event('click', { bubbles: true }));
  const left = parseFloat(panel.style.left);
  const top = parseFloat(panel.style.top);
  assert.equal(panel.dataset.placement, 'top', 'Must flip above near bottom edge');
  assert.ok(left >= 12 && left + 300 <= 360 - 12, `Popover left=${left} overflowed 360px viewport`);
  assert.ok(top >= 12 && top + 180 <= 400 - 12, `Popover top=${top} overflowed 400px viewport`);

  // Close popover & verify tooltip clamp when trigger is taller than remaining bottom space
  doc.dispatchEvent(Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: 'Escape' }));
  // Oversized popover (> viewport width) must still clamp left to edge=12 instead of negative
  panel.getBoundingClientRect = () => ({ left: 0, top: 0, right: 380, bottom: 420, width: 380, height: 420 });
  trigger.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(parseFloat(panel.style.left), 12);
  assert.equal(parseFloat(panel.style.top), 12);
});

test('Multi-root destroy(rootA) cleans exiting toast & detached portal modal without disrupting rootB, and wp.js tolerates missing ResizeObserver', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const wpSrc = fs.readFileSync(path.join(rootDir, 'src/hosts/wp.js'), 'utf8');
  const { doc, win, sandbox } = createRichSandbox();
  delete win.ResizeObserver;
  win.wp = {
    media: () => {
      const handlers = {};
      return {
        on(ev, fn) { handlers[ev] = fn; },
        once(ev, fn) { handlers[ev] = fn; },
        open() { handlers.close?.(); },
        detach() {},
        dispose() {},
      };
    },
  };

  vm.runInNewContext(wpSrc, sandbox);
  vm.runInNewContext(bundleSrc, sandbox);

  const origCreateElement = doc.createElement;
  const mk = (tag, attrs = {}, text = '') => {
    const el = origCreateElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    });
    if (text) el.textContent = text;
    return el;
  };
  doc.createElement = (tag) => {
    const el = origCreateElement(tag);
    if (String(tag).toLowerCase() === 'div') {
      let rawHtml = '';
      Object.defineProperty(el, 'innerHTML', {
        get: () => rawHtml,
        set: (val) => {
          rawHtml = String(val || '');
          if (rawHtml.includes('kiln-toast__title')) {
            el.replaceChildren(
              mk('span', { class: 'kiln-toast__icon' }),
              mk('strong', { class: 'kiln-toast__title' }),
              mk('span', { class: 'kiln-toast__message' }),
              mk('button', { type: 'button', class: 'kiln-toast__action' }),
              mk('button', { type: 'button', class: 'kiln-toast__close' }),
              mk('span', { class: 'kiln-toast__progress' }),
            );
          }
        },
      });
    }
    return el;
  };
  const rootA = mk('div', { class: 'kiln-admin', id: 'ra' });
  const rootB = mk('div', { class: 'kiln-admin', id: 'rb' });
  const modalA = mk('div', { class: 'kiln-modal', id: 'ma', 'data-kiln-modal': '' });
  const picker = mk('div', { 'data-kiln-media-picker': '' });
  rootA.appendChild(picker);
  doc.body.append(rootA, rootB, modalA);

  const api = win.KilnUI;
  api.init(doc);
  // Repeated init must stay idempotent
  api.init(doc);

  // Detached WP media picker close must not throw
  picker.remove();
  picker.dispatchEvent(new CustomEvent('kiln:media-pick', { bubbles: true, cancelable: true, detail: { apply() {} } }));

  // Toast exiting on rootA is cleared immediately when rootA is destroyed
  doc.body.appendChild(rootA);
  api.init(rootA);
  api.toast.show({ root: rootA, type: 'success', title: 'Root A' });
  api.toast.dismiss();
  api.destroy(rootA);
  assert.equal(doc.querySelectorAll('.kiln-toast').length, 0);

  // Modal owned by rootB stays open while rootA is destroyed; manually removed modal unwinds cleanly
  const modalB = mk('div', { class: 'kiln-modal', id: 'mb', 'data-kiln-modal': '' });
  rootB.appendChild(modalB);
  api.init(rootB);
  api.modal.open('mb', null, rootB);
  assert.equal(api.modal.getActive(), modalB);
  api.destroy(rootA);
  assert.equal(api.modal.getActive(), modalB, 'Destroying rootA must not close rootB modal');
  modalB.remove();
  api.destroy(null);
  assert.equal(api.modal.getActive(), null);
  assert.equal(doc.documentElement.classList.contains('kiln-modal-open'), false);
});

test('CSS visual consistency and accessibility fallbacks hold across core and docs/home.css', () => {
  const distCss = fs.readFileSync(path.join(rootDir, 'dist/css/kiln-ui.css'), 'utf8');
  assert.equal(distCss.includes('11.5px'), false, 'dist/css/kiln-ui.css must not contain sub-pixel 11.5px');
  assert.ok(distCss.includes('--kiln-radius-xl: 14px'), 'Missing --kiln-radius-xl token');
  assert.ok(distCss.includes('--kiln-shadow-stage:'), 'Missing --kiln-shadow-stage token');
  assert.ok(distCss.includes('@media (prefers-contrast: more)'), 'Missing prefers-contrast: more fallback');
  assert.ok(distCss.includes('.kiln-ai-stage:not(.is-revealing)'), 'Missing reduced-transparency fallback for .kiln-ai-stage');
  assert.ok(distCss.includes('.kiln-loading-screen--backdrop'), 'Missing reduced-transparency fallback for .kiln-loading-screen--backdrop');
  assert.ok(distCss.includes('@media (max-width: 600px) and (prefers-reduced-transparency: reduce)'), 'Missing mobile reduced-transparency fallback for .kiln-save-bar');

  const tokensCss = fs.readFileSync(path.join(rootDir, 'src/css/00-tokens.css'), 'utf8');
  const homeCss = fs.readFileSync(path.join(rootDir, 'docs/home.css'), 'utf8');
  const readVar = (css, name) => css.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]?.trim();

  assert.equal(readVar(homeCss, '--home-ink'), readVar(tokensCss, '--kiln-text'));
  assert.equal(readVar(homeCss, '--home-ink-subtle'), readVar(tokensCss, '--kiln-text-subtle'));
  assert.equal(readVar(homeCss, '--home-ok'), readVar(tokensCss, '--kiln-success'));
  assert.equal(readVar(homeCss, '--home-warn'), readVar(tokensCss, '--kiln-warning'));
  assert.ok(homeCss.includes('@media (prefers-reduced-transparency: reduce)'), 'docs/home.css missing prefers-reduced-transparency fallback');
  assert.ok(homeCss.includes('@media (prefers-contrast: more)'), 'docs/home.css missing prefers-contrast fallback');
});

test('Apple HIG refinements: rem typography scaling, >=3:1 high-contrast control borders, KV non-shattering dt, mobile date sheet, bottom editor actions, and live AI field hint', () => {
  const tokensCss = fs.readFileSync(path.join(rootDir, 'src/css/00-tokens.css'), 'utf8');
  for (const token of ['--kiln-text-xs', '--kiln-text-sm', '--kiln-text-md', '--kiln-text-lg', '--kiln-text-xl', '--kiln-text-2xl', '--kiln-text-3xl', '--kiln-h-sm', '--kiln-h-md', '--kiln-h-lg', '--kiln-h-input']) {
    const val = tokensCss.match(new RegExp(`${token}:\\s*([^;]+);`))?.[1]?.trim() || '';
    assert.ok(val.endsWith('rem'), `${token} must use rem for Dynamic Type scaling (got ${val})`);
  }
  const contrastBlock = tokensCss.split('@media (prefers-contrast: more)')[1] || '';
  assert.ok(contrastBlock.includes('--kiln-border-control: #7c8f9c;'), 'High-contrast control border must be #7c8f9c (>=3:1 non-text contrast)');

  const cardsCss = fs.readFileSync(path.join(rootDir, 'src/css/04-cards.css'), 'utf8');
  assert.ok(cardsCss.includes('max-width: 42%') && cardsCss.includes('word-break: normal'), '.kiln-kv__row dt must guard against single-word vertical shattering');

  const previewCss = fs.readFileSync(path.join(rootDir, 'src/css/11c-preview-frame.css'), 'utf8');
  assert.ok(previewCss.includes('.kiln-editor-bar__actions') && previewCss.includes('env(safe-area-inset-bottom, 0px)'), 'Mobile workbench actions must dock to bottom safe area');

  // Verify DatePicker switches to sheet placement on <=600px viewports and aiField.setLoading updates live hint
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { doc, win, sandbox } = createRichSandbox();
  win.innerWidth = 390;
  win.innerHeight = 844;
  vm.runInNewContext(bundleSrc, sandbox);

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
  const dp = mk('div', { class: 'kiln-date-picker', 'data-kiln-date-picker': '' });
  const dpIn = mk('input', { type: 'hidden', 'data-kiln-date-value': '', value: '2026-12-21' });
  dpIn.value = '2026-12-21';
  dp.appendChild(dpIn);

  const aiField = mk('div', { class: 'kiln-field kiln-ai-field', 'data-kiln-ai-field': '' });
  aiField.appendChild(mk('textarea', { class: 'kiln-textarea' }));
  const hint = mk('span', { class: 'kiln-hint', 'aria-live': 'polite' }, 'Original helper text');
  aiField.appendChild(hint);

  root.append(dp, aiField);
  doc.body.appendChild(root);

  win.KilnUI.init(root);
  const dpTrigger = dp.querySelector('.kiln-date-picker__trigger');
  assert.ok(dpTrigger, 'DatePicker trigger must mount');
  dpTrigger.dispatchEvent(new Event('click'));
  const dpPanel = doc.querySelector('.kiln-date-picker__panel');
  assert.ok(dpPanel, 'DatePicker panel must mount');
  assert.equal(dpPanel.getAttribute('data-placement'), 'sheet', 'Mobile <=600px DatePicker must use bottom sheet placement');

  win.KilnUI.aiField.setLoading(aiField, true, 'Generating product copy…');
  assert.equal(hint.textContent, 'Generating product copy…');
  win.KilnUI.aiField.setLoading(aiField, false);
  assert.equal(hint.textContent, 'Original helper text');
});

test('06-listbox.css pre-hydration reservation uses :where() low specificity so filter-bar and pagination-bar widths win', () => {
  const listboxCss = fs.readFileSync(path.join(rootDir, 'src/css/06-listbox.css'), 'utf8');
  const tableCss = fs.readFileSync(path.join(rootDir, 'src/css/07-table.css'), 'utf8');

  assert.match(
    listboxCss,
    /:where\(\.kiln-admin\)\s+select:where\(\[data-kiln-listbox\],\s*\[data-kiln-combobox\]\):not\(\[aria-hidden="true"\]\)\s*\{/,
    'Base pre-hydration select reservation must lower specificity via :where()',
  );
  assert.match(
    listboxCss,
    /:where\(\.kiln-admin\)\s+select\.kiln-select--sm:where\(\[data-kiln-listbox\],\s*\[data-kiln-combobox\]\):not\(\[aria-hidden="true"\]\)\s*\{([^}]*)\}/,
    '--sm pre-hydration select reservation must lower specificity via :where()',
  );
  const smBlock = listboxCss.match(
    /:where\(\.kiln-admin\)\s+select\.kiln-select--sm:where\(\[data-kiln-listbox\],\s*\[data-kiln-combobox\]\):not\(\[aria-hidden="true"\]\)\s*\{([^}]*)\}/,
  )?.[1] || '';
  assert.doesNotMatch(smBlock, /\bwidth\s*:/, '--sm pre-hydration reservation must not re-declare width');
  assert.doesNotMatch(
    listboxCss,
    /(?<!:where\()\.kiln-admin\s+select(?:\.kiln-select--sm)?\[data-kiln-(?:listbox|combobox)\]/,
    '06-listbox.css must not use high-specificity (0,3,1) .kiln-admin select[data-kiln-listbox/combobox] selectors',
  );

  // Confirm contextual width rules remain present at (0,2,0) > base reservation (0,1,1), including unclassed select[data-kiln-listbox/combobox]
  assert.match(tableCss, /\.kiln-filter-bar__controls\s+\.kiln-select[\s\S]*?:where\(select\[data-kiln-listbox\],\s*select\[data-kiln-combobox\]\)[\s\S]*?\{[\s\S]*?width:\s*152px;/);
  assert.match(tableCss, /\.kiln-pagination-bar__controls\s+:is\(\.kiln-select,\s*\.kiln-listbox,\s*:where\(select\[data-kiln-listbox\],\s*select\[data-kiln-combobox\]\)[\s\S]*?\{[\s\S]*?width:\s*auto;/);

  // Confirm 12-wp-compat.css pairs contextual (0,4,1) rules so .wp-core-ui .kiln-admin select.kiln-select (0,3,1) does not force 100% width in filter/pagination bars
  const wpCss = fs.readFileSync(path.join(rootDir, 'src/css/12-wp-compat.css'), 'utf8');
  assert.match(
    wpCss,
    /\.wp-core-ui\s+\.kiln-admin\s+\.kiln-filter-bar__controls\s+select\.kiln-select,[\s\S]*?\.wp-core-ui\s+\.kiln-admin\s+\.kiln-filter-bar__controls\s+select\[data-kiln-listbox\],[\s\S]*?\.wp-core-ui\s+\.kiln-admin\s+\.kiln-filter-bar__controls\s+select\[data-kiln-combobox\][\s\S]*?\{[\s\S]*?width:\s*152px;[\s\S]*?min-width:\s*136px;/,
    '12-wp-compat.css must preserve 152px width for filter-bar selects in WP host',
  );
  assert.match(
    wpCss,
    /\.wp-core-ui\s+\.kiln-admin\s+\.kiln-pagination-bar__controls\s+select\.kiln-select,[\s\S]*?\.wp-core-ui\s+\.kiln-admin\s+\.kiln-pagination-bar__controls\s+select\[data-kiln-listbox\],[\s\S]*?\.wp-core-ui\s+\.kiln-admin\s+\.kiln-pagination-bar__controls\s+select\[data-kiln-combobox\][\s\S]*?\{[\s\S]*?width:\s*auto;[\s\S]*?min-width:\s*0;/,
    '12-wp-compat.css must preserve auto width for pagination-bar selects in WP host',
  );
  const wpMobileBlock = wpCss.split('@media (max-width: 600px)')[1] || '';
  assert.match(
    wpMobileBlock,
    /\.wp-core-ui\s+\.kiln-admin\s+\.kiln-filter-bar__controls\s+select\.kiln-select[\s\S]*?\{[\s\S]*?width:\s*100%;[\s\S]*?min-width:\s*0;/,
    '12-wp-compat.css <=600px block must restore 100% width for filter-bar selects on mobile WP',
  );
});

test('Dropdown closes on Tab / external focusin, and Popover assigns dialog ARIA, auto-focuses on open, and closes on boundary Tab', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { doc, win, sandbox } = createRichSandbox();
  sandbox.Node = sandbox.Element;
  win.Node = sandbox.Element;
  win.matchMedia = () => ({ matches: true }); // reduced motion -> synchronous hide
  sandbox.matchMedia = win.matchMedia;

  const mk = (tag, attrs = {}, text = '') => {
    const el = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    }
    if (text) el.textContent = text;
    el.getClientRects = () => [{ width: 100, height: 32 }];
    return el;
  };

  const root = mk('div', { class: 'kiln-admin' });

  // 1. Dropdown fixture
  const dd = mk('div', { class: 'kiln-dropdown', 'data-kiln-dropdown': '' });
  const ddTrigger = mk('button', { type: 'button', 'data-kiln-dropdown-trigger': '' }, 'Actions');
  const ddMenu = mk('div', { class: 'kiln-dropdown__menu', 'data-kiln-dropdown-menu': '' });
  const ddItem1 = mk('button', { type: 'button', class: 'kiln-dropdown__item', role: 'menuitem' }, 'Edit');
  const ddItem2 = mk('button', { type: 'button', class: 'kiln-dropdown__item', role: 'menuitem' }, 'Archive');
  ddMenu.append(ddItem1, ddItem2);
  dd.append(ddTrigger, ddMenu);

  // 2. Interactive popover fixture (disabled button skipped -> 2 enabled buttons)
  const pop = mk('div', { class: 'kiln-popover', 'data-kiln-popover': '' });
  const popTrigger = mk('button', { type: 'button', 'data-kiln-popover-trigger': '' }, 'Filter');
  const popPanel = mk('div', { class: 'kiln-popover__panel', 'data-kiln-popover-panel': '' });
  const popDisabled = mk('button', { type: 'button', class: 'kiln-btn', disabled: '' }, 'Disabled');
  popDisabled.disabled = true;
  const popFirstBtn = mk('button', { type: 'button', class: 'kiln-btn' }, 'Reset');
  const popLastBtn = mk('button', { type: 'button', class: 'kiln-btn kiln-btn--primary' }, 'Apply');
  popPanel.append(popDisabled, popFirstBtn, popLastBtn);
  pop.append(popTrigger, popPanel);

  // 3. Static popover fixture (no inner focusable controls -> fallback tabindex="-1")
  const plainPop = mk('div', { class: 'kiln-popover', 'data-kiln-popover': '' });
  const plainTrigger = mk('button', { type: 'button', 'data-kiln-popover-trigger': '' }, 'Help');
  const plainPanel = mk('div', { class: 'kiln-popover__panel', 'data-kiln-popover-panel': '' }, 'Read-only hint');
  plainPop.append(plainTrigger, plainPanel);

  const outsideBtn = mk('button', { type: 'button' }, 'Outside');
  root.append(dd, pop, plainPop, outsideBtn);

  const consoleErrors = [];
  sandbox.console = { ...console, error: (...args) => consoleErrors.push(args) };

  vm.runInNewContext(bundleSrc, sandbox);
  doc.body.appendChild(root);
  const api = win.KilnUI;
  api.init(root);
  assert.equal(consoleErrors.length, 0, `Expected 0 module init errors with read-only SVGElement.className, got: ${JSON.stringify(consoleErrors)}`);

  // Popover ARIA defaults
  assert.equal(popTrigger.getAttribute('aria-haspopup'), 'dialog');
  assert.equal(popPanel.getAttribute('role'), 'dialog');
  assert.equal(plainTrigger.getAttribute('aria-haspopup'), 'dialog');
  assert.equal(plainPanel.getAttribute('role'), 'dialog');

  // Dropdown closes on Tab (restoring trigger focus when focus was inside menu)
  ddTrigger.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
  assert.equal(ddMenu.hidden, false);
  assert.equal(ddTrigger.getAttribute('aria-expanded'), 'true');
  ddItem1.focus();
  doc.dispatchEvent(Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: 'Tab', shiftKey: false }));
  assert.equal(ddMenu.hidden, true);
  assert.equal(ddTrigger.getAttribute('aria-expanded'), 'false');
  assert.equal(doc.activeElement, ddTrigger);

  // Dropdown closes when focusin moves to an external element
  ddTrigger.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
  assert.equal(ddMenu.hidden, false);
  outsideBtn.dispatchEvent(new Event('focusin', { bubbles: true }));
  assert.equal(ddMenu.hidden, true);
  assert.equal(ddTrigger.getAttribute('aria-expanded'), 'false');

  // Popover moves focus to first enabled button inside panel on open
  popTrigger.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
  assert.equal(popPanel.hidden, false);
  assert.equal(doc.activeElement, popFirstBtn);

  // Forward Tab from first button (not at end) keeps popover open; Shift+Tab at first button closes and restores trigger
  doc.dispatchEvent(Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: 'Tab', shiftKey: false }));
  assert.equal(popPanel.hidden, false);
  const shiftTabAtStart = Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: 'Tab', shiftKey: true });
  doc.dispatchEvent(shiftTabAtStart);
  assert.equal(shiftTabAtStart.defaultPrevented, true);
  assert.equal(popPanel.hidden, true);
  assert.equal(doc.activeElement, popTrigger);

  // Forward Tab from last button closes popover
  popTrigger.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
  assert.equal(popPanel.hidden, false);
  popLastBtn.focus();
  doc.dispatchEvent(Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: 'Tab', shiftKey: false }));
  assert.equal(popPanel.hidden, true);
  assert.equal(popTrigger.getAttribute('aria-expanded'), 'false');

  // Popover without inner focusable controls falls back to panel tabindex="-1" and closes on Tab
  plainTrigger.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
  assert.equal(plainPanel.hidden, false);
  assert.equal(plainPanel.getAttribute('tabindex'), '-1');
  assert.equal(doc.activeElement, plainPanel);
  doc.dispatchEvent(Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: 'Tab', shiftKey: false }));
  assert.equal(plainPanel.hidden, true);
});

test('Forms & patterns a11y/lifecycle: progress ARIA, clickable rows, per-root secret i18n, segmented roving keys, notice-dismiss event, and gallery destroy cleanup', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { doc, win, sandbox } = createRichSandbox();
  win.matchMedia = () => ({ matches: true });
  sandbox.matchMedia = win.matchMedia;

  const docPointerDownSignals = [];
  const origDocAddEventListener = doc.addEventListener.bind(doc);
  doc.addEventListener = (type, listener, options) => {
    if (type === 'pointerdown' && options && typeof options === 'object' && options.signal) {
      docPointerDownSignals.push(options.signal);
    }
    return origDocAddEventListener(type, listener, options);
  };

  const mk = (tag, attrs = {}, text = '') => {
    const el = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    }
    if (text) el.textContent = text;
    return el;
  };

  // Root A (zh) & Root B (en)
  const rootZh = mk('div', { class: 'kiln-admin', id: 'root-zh' });
  const rootEn = mk('div', { class: 'kiln-admin', id: 'root-en' });

  // 1. Progress bars (determinate vs indeterminate)
  const progWrap = mk('div', { class: 'kiln-progress' });
  const progTrack = mk('div', { class: 'kiln-progress__track' });
  const progBar = mk('div', { class: 'kiln-progress__bar', 'data-kiln-progress': '64' });
  progTrack.appendChild(progBar);
  progWrap.appendChild(progTrack);

  const indetWrap = mk('div', { class: 'kiln-progress kiln-progress--indeterminate' });
  const indetTrack = mk('div', { class: 'kiln-progress__track' });
  const indetBar = mk('div', { class: 'kiln-progress__bar', 'data-kiln-progress': '40' });
  indetTrack.appendChild(indetBar);
  indetWrap.appendChild(indetTrack);

  // 2. Clickable table row
  const table = mk('table', { class: 'kiln-table' });
  const tbody = mk('tbody');
  const row = mk('tr', { 'data-kiln-row-click': '' });
  const cell = mk('td');
  const innerBtn = mk('button', { type: 'button', class: 'kiln-btn' }, 'Action');
  cell.appendChild(innerBtn);
  row.appendChild(cell);
  tbody.appendChild(row);
  table.appendChild(tbody);

  // 3. Multi-root secret toggles
  const buildSecret = (val) => {
    const wrap = mk('div', { class: 'kiln-secret' });
    const input = mk('input', { type: 'password', class: 'kiln-input', value: val });
    input.value = val;
    const toggle = mk('button', { type: 'button', class: 'kiln-secret__toggle', 'data-kiln-secret-toggle': '' });
    wrap.append(input, toggle);
    return { wrap, input, toggle };
  };
  const secretZh = buildSecret('sk_zh_123');
  const secretEn = buildSecret('sk_en_456');

  // 4. Segmented control keyboard roving
  const seg = mk('div', { class: 'kiln-segmented', 'data-kiln-segmented': '' });
  const segDay = mk('button', { type: 'button', class: 'kiln-segmented__item is-active', 'data-value': 'day', 'aria-pressed': 'true' }, 'Day');
  const segWeek = mk('button', { type: 'button', class: 'kiln-segmented__item', 'data-value': 'week', 'aria-pressed': 'false' }, 'Week');
  const segMonth = mk('button', { type: 'button', class: 'kiln-segmented__item', 'data-value': 'month', 'aria-pressed': 'false' }, 'Month');
  seg.append(segDay, segWeek, segMonth);

  // 5. Dismissible notice
  const notice = mk('div', { class: 'kiln-notice' });
  const dismissBtn = mk('button', { type: 'button', class: 'kiln-notice__close', 'data-kiln-notice-dismiss': '' }, 'Close');
  notice.appendChild(dismissBtn);

  // 6. Gallery grid
  const gallery = mk('div', { class: 'kiln-gallery-grid', 'data-kiln-gallery': '' });
  const tile = mk('div', { class: 'kiln-gallery-tile is-active' });
  gallery.appendChild(tile);

  // 7. SSR pre-rendered Tag Input (hardcoded English aria-label="Remove" vs custom data-remove-label)
  const buildSsrTagInput = (val1, defaultAria, customLabel = '') => {
    const wrap = mk('div', { class: 'kiln-tag-input', 'data-kiln-tag-input': '' });
    const list = mk('div', { class: 'kiln-tag-input__list' });
    const tag1 = mk('span', { class: 'kiln-tag kiln-tag--primary', 'data-tag-val': val1 });
    tag1.appendChild(mk('span', {}, val1));
    const rm1 = mk('button', { type: 'button', class: 'kiln-tag__remove', 'aria-label': defaultAria });
    tag1.appendChild(rm1);
    list.appendChild(tag1);

    let rmCustom = null;
    let hiddenVal = val1;
    if (customLabel) {
      const tag2 = mk('span', { class: 'kiln-tag kiln-tag--primary', 'data-tag-val': 'Pinned' });
      tag2.appendChild(mk('span', {}, 'Pinned'));
      rmCustom = mk('button', { type: 'button', class: 'kiln-tag__remove', 'aria-label': 'Remove', 'data-remove-label': customLabel });
      tag2.appendChild(rmCustom);
      list.appendChild(tag2);
      hiddenVal = `${val1},Pinned`;
    }
    const entry = mk('input', { type: 'text', class: 'kiln-tag-input__entry' });
    const hidden = mk('input', { type: 'hidden', 'data-kiln-tag-value': '', value: hiddenVal });
    hidden.value = hiddenVal;
    wrap.append(list, entry, hidden);
    return { wrap, list, rm1, rmCustom };
  };
  const ssrTagsZh = buildSsrTagInput('GIFT-', 'Remove', '取消固定');
  const ssrTagsEn = buildSsrTagInput('VIP-', '移除');

  const outsideArea = mk('div', { id: 'outside' });

  rootZh.append(progWrap, indetWrap, table, secretZh.wrap, seg, notice, gallery, ssrTagsZh.wrap);
  rootEn.append(secretEn.wrap, ssrTagsEn.wrap);

  vm.runInNewContext(bundleSrc, sandbox);
  doc.body.append(rootZh, rootEn, outsideArea);
  const api = win.KilnUI;
  api.configure({ root: rootZh, locale: 'zh' });
  api.configure({ root: rootEn, locale: 'en' });
  api.init(doc);

  // (1) Progress ARIA attributes
  assert.equal(progTrack.getAttribute('role'), 'progressbar');
  assert.equal(progTrack.getAttribute('aria-valuemin'), '0');
  assert.equal(progTrack.getAttribute('aria-valuemax'), '100');
  assert.equal(progTrack.getAttribute('aria-valuenow'), '64');
  progBar.dataset.kilnProgress = '88';
  api.init(rootZh);
  assert.equal(progTrack.getAttribute('aria-valuenow'), '88');
  assert.equal(indetTrack.hasAttribute('role'), false, 'Indeterminate progress track must not receive numeric progressbar ARIA');
  assert.equal(indetTrack.hasAttribute('aria-valuenow'), false);

  // (2) tr[data-kiln-row-click] tabindex, Enter/Space activation, and inner-control isolation
  assert.equal(row.getAttribute('tabindex'), '0');
  let rowClicks = 0;
  row.addEventListener('click', (e) => {
    if (e.target === row) rowClicks += 1;
  });
  const enterOnRow = Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: 'Enter' });
  row.dispatchEvent(enterOnRow);
  assert.equal(enterOnRow.defaultPrevented, true);
  assert.equal(rowClicks, 1);

  const spaceOnRow = Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: ' ' });
  row.dispatchEvent(spaceOnRow);
  assert.equal(spaceOnRow.defaultPrevented, true);
  assert.equal(rowClicks, 2);

  // Keydown originating on nested button must not trigger row.click()
  innerBtn.dispatchEvent(Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: 'Enter' }));
  assert.equal(rowClicks, 2);

  // (3) Per-root secret toggle locale & aria-pressed sync
  const zhDict = api.getI18n(rootZh);
  const enDict = api.getI18n(rootEn);
  assert.match(zhDict.showSecret, /[\u4e00-\u9fff]/);
  assert.match(enDict.showSecret, /^[A-Za-z\s]+$/);
  assert.equal(secretZh.toggle.getAttribute('aria-label'), zhDict.showSecret);
  assert.equal(secretZh.toggle.getAttribute('aria-pressed'), 'false');
  assert.equal(secretEn.toggle.getAttribute('aria-label'), enDict.showSecret);
  assert.equal(secretEn.toggle.getAttribute('aria-pressed'), 'false');

  secretZh.toggle.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(secretZh.input.type, 'text');
  assert.equal(secretZh.toggle.getAttribute('aria-label'), zhDict.hideSecret);
  assert.equal(secretZh.toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(secretEn.toggle.getAttribute('aria-pressed'), 'false');

  secretEn.toggle.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(secretEn.input.type, 'text');
  assert.equal(secretEn.toggle.getAttribute('aria-label'), enDict.hideSecret);
  assert.equal(secretEn.toggle.getAttribute('aria-pressed'), 'true');

  secretZh.toggle.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(secretZh.input.type, 'password');
  assert.equal(secretZh.toggle.getAttribute('aria-label'), zhDict.showSecret);
  assert.equal(secretZh.toggle.getAttribute('aria-pressed'), 'false');

  // (4) Segmented ArrowRight / ArrowLeft / Home / End roving & kiln:change
  const segChanges = [];
  rootZh.addEventListener('kiln:change', (e) => segChanges.push(e.detail?.value));
  segDay.focus();

  seg.dispatchEvent(Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: 'ArrowRight' }));
  assert.equal(doc.activeElement, segWeek);
  assert.equal(segWeek.classList.contains('is-active'), true);
  assert.equal(segWeek.getAttribute('aria-pressed'), 'true');

  seg.dispatchEvent(Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: 'End' }));
  assert.equal(doc.activeElement, segMonth);

  seg.dispatchEvent(Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: 'Home' }));
  assert.equal(doc.activeElement, segDay);

  seg.dispatchEvent(Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: 'ArrowLeft' }));
  assert.equal(doc.activeElement, segMonth);
  assert.deepEqual(segChanges, ['week', 'month', 'day', 'month']);

  // Dynamically appended segmented item responds to delegated click and syncs sliding thumb geometry
  const segYear = mk('button', { type: 'button', class: 'kiln-segmented__item', 'data-value': 'year', 'aria-pressed': 'false' }, 'Year');
  segYear.offsetWidth = 96;
  segYear.offsetLeft = 240;
  seg.appendChild(segYear);
  segYear.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(segYear.classList.contains('is-active'), true);
  assert.equal(segYear.getAttribute('aria-pressed'), 'true');
  assert.equal(segMonth.classList.contains('is-active'), false);
  assert.equal(segChanges.at(-1), 'year');
  const segThumb = seg.querySelector('.kiln-segmented__thumb');
  assert.ok(segThumb, 'Segmented thumb element must exist');
  assert.equal(segThumb.style.width, '96px');
  assert.equal(segThumb.style.transform, 'translateX(240px)');

  // (4b) SSR pre-rendered .kiln-tag__remove syncs localized removeLabel per root without duplicating tags
  assert.equal(ssrTagsZh.list.querySelectorAll('.kiln-tag[data-tag-val]').length, 2);
  assert.equal(ssrTagsZh.rm1.getAttribute('aria-label'), '移除');
  assert.equal(ssrTagsZh.rmCustom.getAttribute('aria-label'), '取消固定');
  assert.equal(ssrTagsEn.list.querySelectorAll('.kiln-tag[data-tag-val]').length, 1);
  assert.equal(ssrTagsEn.rm1.getAttribute('aria-label'), 'Remove');

  // (5) [data-kiln-notice-dismiss] dispatches bubbling kiln:notice-dismiss
  let dismissedCount = 0;
  rootZh.addEventListener('kiln:notice-dismiss', (e) => {
    if (e.target === notice) dismissedCount += 1;
  });
  dismissBtn.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
  assert.equal(dismissedCount, 1);

  // (6) Gallery ready flag + document pointerdown listener & row-click cleanup on destroy(rootZh)
  assert.equal(gallery.dataset.kilnGalleryReady, 'true');
  assert.ok(docPointerDownSignals.length >= 1, 'Expected gallery to register abortable document pointerdown listener');
  assert.equal(docPointerDownSignals.every((s) => s.aborted === false), true);
  outsideArea.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  assert.equal(tile.classList.contains('is-active'), false, 'Active gallery tile should clear on outside pointerdown while mounted');

  api.destroy(rootZh);
  assert.equal(gallery.dataset.kilnGalleryReady, undefined);
  assert.equal(docPointerDownSignals.every((s) => s.aborted === true), true, 'destroy(root) must abort gallery document pointerdown listener');
  tile.classList.add('is-active');
  outsideArea.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  assert.equal(tile.classList.contains('is-active'), true, 'Aborted document pointerdown listener must no longer fire after destroy');

  assert.equal(row.hasAttribute('tabindex'), false, 'destroy(root) must remove auto-added row tabindex');
  assert.equal(row.dataset.kilnRowClickReady, undefined);
  row.dispatchEvent(Object.assign(new Event('keydown', { bubbles: true, cancelable: true }), { key: 'Enter' }));
  assert.equal(rowClicks, 2, 'Destroyed row must not trigger click on Enter');
});

test('02-layout.css .kiln-breadcrumb a compensates negative horizontal margin in max-width and enforces nowrap ellipsis to prevent CJK two-line wrapping', () => {
  const layoutCss = fs.readFileSync(path.join(rootDir, 'src/css/02-layout.css'), 'utf8');
  const linkBlock = layoutCss.match(/\.kiln-breadcrumb\s+a\s*\{([^}]*)\}/)?.[1] || '';
  assert.ok(linkBlock.length > 0, 'Missing .kiln-breadcrumb a rule in src/css/02-layout.css');

  const marginMatch = linkBlock.match(/\bmargin:\s*(-?\d+)px\s+-(\d+)px\s*;/);
  assert.ok(marginMatch, '.kiln-breadcrumb a should declare negative hit-area margin');
  const horizBleed = Number(marginMatch[2]) * 2;
  assert.doesNotMatch(
    linkBlock,
    /\bmax-width:\s*100%\s*;/,
    '.kiln-breadcrumb a must not use uncompensated max-width: 100% alongside negative horizontal margin (squeezes CJK text by 2*pad)',
  );
  assert.match(
    linkBlock,
    new RegExp(`\\bmax-width:\\s*calc\\(100%\\s*\\+\\s*${horizBleed}px\\)\\s*;`),
    `.kiln-breadcrumb a max-width must compensate +${horizBleed}px negative horizontal margin`,
  );
  assert.match(linkBlock, /\bwhite-space:\s*nowrap\s*;/, '.kiln-breadcrumb a must enforce white-space: nowrap');
  assert.match(linkBlock, /\boverflow:\s*hidden\s*;/, '.kiln-breadcrumb a must set overflow: hidden for long-crumb truncation');
  assert.match(linkBlock, /\btext-overflow:\s*ellipsis\s*;/, '.kiln-breadcrumb a must set text-overflow: ellipsis');

  const iconBlock = layoutCss.match(/\.kiln-breadcrumb\s+a\s+\.kiln-icon\s*\{([^}]*)\}/)?.[1] || '';
  assert.match(iconBlock, /\bflex-shrink:\s*0\s*;/, '.kiln-breadcrumb a .kiln-icon must not shrink');

  const stepperMobileBlock = layoutCss.match(
    /\.kiln-stepper:not\(\.kiln-stepper--compact\)\.kiln-stepper--interactive\s+\.kiln-stepper__btn\s*\{([^}]*)\}/,
  )?.[1] || '';
  assert.doesNotMatch(stepperMobileBlock, /\bwidth:\s*100%\s*;/);
  assert.match(stepperMobileBlock, /\bwidth:\s*calc\(100%\s*\+\s*16px\)\s*;/);
});

test('.kiln-section-nav and .kiln-canvas-tabs mount .kiln-tabs__ink, slide non-instantaneously on active switch (preserving mid-flight resize), and clean up on destroy', () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { doc, win, sandbox } = createRichSandbox();
  sandbox.Element = RichElement;
  win.Element = RichElement;

  // Enable full motion so syncInk distinguishes instant=true vs smooth (instant=false)
  win.matchMedia = (q) => ({ matches: q === '(hover: hover)' });
  sandbox.matchMedia = win.matchMedia;

  let now = 1000;
  sandbox.performance = { now: () => now };
  win.performance = sandbox.performance;

  const mutationObservers = [];
  class ControllableMutationObserver {
    constructor(cb) {
      this.cb = cb;
      this.target = null;
      this.disconnected = false;
      mutationObservers.push(this);
    }
    observe(target) {
      this.target = target;
    }
    disconnect() {
      this.disconnected = true;
    }
    trigger(records) {
      if (!this.disconnected) this.cb(records);
    }
  }
  sandbox.MutationObserver = ControllableMutationObserver;
  win.MutationObserver = ControllableMutationObserver;

  const resizeObservers = new Map();
  class ControllableResizeObserver {
    constructor(cb) {
      this.cb = cb;
    }
    observe(target) {
      resizeObservers.set(target, this.cb);
    }
    disconnect() {}
  }
  sandbox.ResizeObserver = ControllableResizeObserver;
  win.ResizeObserver = ControllableResizeObserver;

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

  // 1. .kiln-section-nav fixture (including a wrapped second-row link)
  const nav = mk('nav', { class: 'kiln-section-nav', 'aria-label': 'Section navigation' });
  const link1 = mk('a', { class: 'kiln-section-nav__link is-active', href: '#rules', 'aria-current': 'page' }, 'All rules');
  Object.assign(link1, { offsetLeft: 0, offsetTop: 0, offsetWidth: 88, offsetHeight: 36 });
  const link2 = mk('a', { class: 'kiln-section-nav__link', href: '#logs' }, 'Delivery logs');
  Object.assign(link2, { offsetLeft: 104, offsetTop: 0, offsetWidth: 96, offsetHeight: 36 });
  const link3 = mk('a', { class: 'kiln-section-nav__link', href: '#keys' }, 'Signing keys');
  Object.assign(link3, { offsetLeft: 12, offsetTop: 40, offsetWidth: 84, offsetHeight: 36 });
  nav.append(link1, link2, link3);

  // 2. .kiln-canvas-tabs fixture inside [data-kiln-tabs]
  const canvasGroup = mk('div', { 'data-kiln-tabs': '' });
  const canvasList = mk('div', { class: 'kiln-canvas-tabs', role: 'tablist' });
  const cTab1 = mk('button', { type: 'button', class: 'kiln-card__tab is-active', role: 'tab', 'data-kiln-tab': 'desktop', 'aria-selected': 'true' }, 'Desktop');
  Object.assign(cTab1, { offsetLeft: 0, offsetTop: 0, offsetWidth: 82, offsetHeight: 38 });
  const cTab2 = mk('button', { type: 'button', class: 'kiln-card__tab', role: 'tab', 'data-kiln-tab': 'mobile', 'aria-selected': 'false' }, 'Mobile');
  Object.assign(cTab2, { offsetLeft: 90, offsetTop: 0, offsetWidth: 74, offsetHeight: 38 });
  canvasList.append(cTab1, cTab2);
  const cPanel1 = mk('div', { role: 'tabpanel', 'data-kiln-panel': 'desktop' }, 'Desktop preview');
  const cPanel2 = mk('div', { role: 'tabpanel', 'data-kiln-panel': 'mobile', hidden: '' }, 'Mobile preview');
  cPanel2.hidden = true;
  canvasGroup.append(canvasList, cPanel1, cPanel2);

  root.append(nav, canvasGroup);

  const consoleErrors = [];
  sandbox.console = { ...console, error: (...args) => consoleErrors.push(args) };

  vm.runInNewContext(bundleSrc, sandbox);
  doc.body.appendChild(root);
  const api = win.KilnUI;
  api.init(root);
  assert.equal(consoleErrors.length, 0, `Expected 0 module init errors with read-only SVGElement.className, got: ${JSON.stringify(consoleErrors)}`);

  // (A) .kiln-section-nav mounts .kiln-tabs__ink with initial geometry
  const navInk = nav.querySelector('.kiln-tabs__ink');
  assert.ok(navInk, '.kiln-section-nav must auto-mount .kiln-tabs__ink');
  assert.equal(nav.classList.contains('has-ink'), true);
  assert.equal(navInk.getAttribute('aria-hidden'), 'true');
  assert.equal(navInk.style.width, '88px');
  assert.equal(navInk.style.transform, 'translateX(0px)');
  assert.equal(navInk.style.top, '35px');

  // Track is-instant toggles on navInk to prove active switches animate smoothly (instant=false)
  const navInstantCalls = [];
  const origNavToggle = navInk.classList.toggle.bind(navInk.classList);
  navInk.classList.toggle = (name, force) => {
    if (name === 'is-instant') navInstantCalls.push(Boolean(force));
    return origNavToggle(name, force);
  };

  // Click link2 -> updates is-active & aria-current and slides smoothly (useInstant === false)
  now = 2000;
  link2.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
  assert.equal(link2.classList.contains('is-active'), true);
  assert.equal(link2.getAttribute('aria-current'), 'page');
  assert.equal(link1.classList.contains('is-active'), false);
  assert.equal(link1.hasAttribute('aria-current'), false);
  assert.equal(navInk.style.width, '96px');
  assert.equal(navInk.style.transform, 'translateX(104px)');
  assert.equal(navInk.style.top, '35px');
  assert.deepEqual(navInstantCalls, [false], 'Click switch on .kiln-section-nav must slide with is-instant=false');

  // Mid-flight ResizeObserver callback (<260ms after switch) must NOT snap with is-instant=true
  now = 2120;
  const navResizeCb = resizeObservers.get(nav);
  assert.equal(typeof navResizeCb, 'function');
  navResizeCb();
  assert.equal(navInstantCalls.at(-1), false, 'Mid-flight resize on .kiln-section-nav must preserve smooth transition');

  // External class mutation (e.g. app/docs toggling .is-active directly to wrapped row link3) triggers smooth slide via MutationObserver
  navInstantCalls.length = 0;
  now = 3000;
  link2.classList.remove('is-active');
  link2.removeAttribute('aria-current');
  link3.classList.add('is-active');
  const navObserver = mutationObservers.find((o) => o.target === nav);
  assert.ok(navObserver, 'Expected MutationObserver attached to .kiln-section-nav');
  navObserver.trigger([{ type: 'attributes', target: link3, attributeName: 'class' }]);
  assert.equal(navInk.style.width, '84px');
  assert.equal(navInk.style.transform, 'translateX(12px)');
  assert.equal(navInk.style.top, '75px', 'Wrapped second-row .kiln-section-nav__link must compute vertical top offset');
  assert.deepEqual(navInstantCalls, [false], 'External .is-active mutation must slide smoothly with is-instant=false');

  // (B) .kiln-canvas-tabs inside [data-kiln-tabs] mounts and slides .kiln-tabs__ink
  const canvasInk = canvasList.querySelector('.kiln-tabs__ink');
  assert.ok(canvasInk, '.kiln-canvas-tabs must mount .kiln-tabs__ink');
  assert.equal(canvasList.classList.contains('has-ink'), true);
  assert.equal(canvasInk.style.width, '82px');
  assert.equal(canvasInk.style.transform, 'translateX(0px)');

  const canvasInstantCalls = [];
  const origCanvasToggle = canvasInk.classList.toggle.bind(canvasInk.classList);
  canvasInk.classList.toggle = (name, force) => {
    if (name === 'is-instant') canvasInstantCalls.push(Boolean(force));
    return origCanvasToggle(name, force);
  };

  now = 4000;
  cTab2.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
  assert.equal(cTab2.classList.contains('is-active'), true);
  assert.equal(cPanel2.hidden, false);
  assert.equal(cPanel1.hidden, true);
  assert.equal(canvasInk.style.width, '74px');
  assert.equal(canvasInk.style.transform, 'translateX(90px)');
  assert.deepEqual(canvasInstantCalls, [false], '.kiln-canvas-tabs switch must slide with is-instant=false');

  // (C) destroy(root) cleans up both .kiln-section-nav and .kiln-canvas-tabs ink, state, and observers
  api.destroy(root);
  assert.equal(nav.querySelector('.kiln-tabs__ink'), null);
  assert.equal(nav.classList.contains('has-ink'), false);
  assert.equal(nav.dataset.kilnSectionNavReady, undefined);
  assert.equal(navObserver.disconnected, true, 'destroy(root) must disconnect .kiln-section-nav MutationObserver');
  assert.equal(canvasList.querySelector('.kiln-tabs__ink'), null);
  assert.equal(canvasList.classList.contains('has-ink'), false);
  assert.equal(canvasGroup.dataset.kilnTabsReady, undefined);
});

test('Repeater data-max-rows + form.reset() (no double listbox), Segmented hidden value + form.reset(), and forced-colors CSS contracts', async () => {
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { doc, win, flushTimers, sandbox } = createRichSandbox();
  sandbox.Element = RichElement;
  win.Element = RichElement;
  win.matchMedia = () => ({ matches: true });
  sandbox.matchMedia = win.matchMedia;

  const mk = (tag, attrs = {}, text = '') => {
    const el = doc.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v);
    }
    if (text) el.textContent = text;
    return el;
  };

  const buildShippingRow = (idxToken, carrierVal, feeVal) => {
    const row = mk('div', { class: 'kiln-repeater__row' });
    const sel = mk('select', { class: 'kiln-select', name: `carrier_${idxToken}`, 'data-kiln-listbox': '', 'aria-label': 'Carrier' });
    const optSf = mk('option', carrierVal === 'sf' ? { value: 'sf', selected: '' } : { value: 'sf' }, 'SF Express');
    const optDhl = mk('option', carrierVal === 'dhl' ? { value: 'dhl', selected: '' } : { value: 'dhl' }, 'DHL');
    sel.append(optSf, optDhl);
    sel.value = carrierVal;
    const fee = mk('input', { type: 'text', class: 'kiln-input', name: `fee_${idxToken}`, value: feeVal });
    const rm = mk('button', { type: 'button', class: 'kiln-btn kiln-btn--ghost', 'data-kiln-repeater-remove': '' }, 'Remove');
    const svgEl = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgEl.setAttribute('class', 'kiln-icon');
    svgEl.setAttribute('aria-hidden', 'true');
    Object.defineProperty(svgEl, 'className', {
      get: () => ({ baseVal: svgEl.getAttribute('class') || 'kiln-icon' }),
    });
    const useEl = doc.createElementNS('http://www.w3.org/2000/svg', 'use');
    useEl.setAttribute('href', '#trash-2');
    svgEl.appendChild(useEl);
    rm.appendChild(svgEl);
    row.append(sel, fee, rm);
    return row;
  };

  const root = mk('div', { class: 'kiln-admin' });
  const form = mk('form', { 'data-kiln-unsaved-guard': '' });

  // (1) Repeater with data-min-rows="1", data-max-rows="3", and 2 initial rows containing select[data-kiln-listbox]
  const rep = mk('div', { class: 'kiln-repeater', 'data-kiln-repeater': '', 'data-min-rows': '1', 'data-max-rows': '3' });
  const repList = mk('div', { class: 'kiln-repeater__list' });
  repList.append(buildShippingRow('1', 'sf', '12'), buildShippingRow('2', 'dhl', '25'));
  const repTpl = mk('template', { 'data-kiln-repeater-template': '' });
  repTpl.appendChild(buildShippingRow('__INDEX__', 'sf', '0'));
  const addBtn = mk('button', { type: 'button', class: 'kiln-btn', 'data-kiln-repeater-add': '' }, 'Add row');
  const countEl = mk('span', { 'data-kiln-repeater-count': '' }, '2');
  rep.append(repList, repTpl, addBtn, countEl);

  // (2) Segmented control with [data-kiln-segmented-value] hidden input inside the same guarded form
  const seg = mk('div', { class: 'kiln-segmented', 'data-kiln-segmented': '' });
  const segHidden = mk('input', { type: 'hidden', name: 'payout_cycle', 'data-kiln-segmented-value': '', value: 'weekly' });
  const segDaily = mk('button', { type: 'button', class: 'kiln-segmented__item', 'data-value': 'daily', 'aria-pressed': 'false' }, 'Daily');
  segDaily.offsetLeft = 4;
  segDaily.offsetWidth = 64;
  const segWeekly = mk('button', { type: 'button', class: 'kiln-segmented__item is-active', 'data-value': 'weekly', 'aria-pressed': 'true' }, 'Weekly');
  segWeekly.offsetLeft = 72;
  segWeekly.offsetWidth = 76;
  const segMonthly = mk('button', { type: 'button', class: 'kiln-segmented__item', 'data-value': 'monthly', 'aria-pressed': 'false' }, 'Monthly');
  segMonthly.offsetLeft = 152;
  segMonthly.offsetWidth = 80;
  seg.append(segHidden, segDaily, segWeekly, segMonthly);

  form.append(rep, seg);
  root.appendChild(form);

  const consoleErrors = [];
  sandbox.console = { ...console, error: (...args) => consoleErrors.push(args) };

  vm.runInNewContext(bundleSrc, sandbox);
  doc.body.appendChild(root);
  const api = win.KilnUI;
  api.init(root);
  assert.equal(consoleErrors.length, 0, `Expected 0 module init errors with read-only SVGElement.className, got: ${JSON.stringify(consoleErrors)}`);

  // Initial baseline: 2 rows, each with 1 hydrated .kiln-listbox, addBtn enabled, segHidden='weekly', form clean
  assert.equal(api.forms.isDirty(form), false);
  assert.equal(repList.querySelectorAll('.kiln-repeater__row').length, 2);
  assert.equal(repList.querySelectorAll('.kiln-listbox').length, 2);
  assert.equal(repList.querySelectorAll('.kiln-listbox .kiln-listbox').length, 0);
  assert.equal(repList.querySelectorAll('[data-kiln-repeater-remove] svg.kiln-icon').length, 2, 'Restored rows must preserve <svg class="kiln-icon">');
  assert.equal(consoleErrors.length, 0);
  assert.equal(addBtn.disabled, false);
  assert.equal(segHidden.value, 'weekly');

  // Adding 3rd row reaches data-max-rows="3", locks addBtn, and marks form dirty
  addBtn.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(repList.querySelectorAll('.kiln-repeater__row').length, 3);
  assert.equal(countEl.textContent, '3');
  assert.equal(addBtn.disabled, true, 'addBtn must lock when data-max-rows="3" is reached');
  assert.equal(api.forms.isDirty(form), true);

  // Clicking addBtn while locked at max-rows does not exceed 3 rows
  addBtn.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(repList.querySelectorAll('.kiln-repeater__row').length, 3);

  // Deleting a row drops below max-rows (to 2) and unlocks addBtn
  repList.querySelectorAll('[data-kiln-repeater-remove]')[2].dispatchEvent(new Event('click', { bubbles: true }));
  flushTimers(300);
  assert.equal(repList.querySelectorAll('.kiln-repeater__row').length, 2);
  assert.equal(addBtn.disabled, false, 'addBtn must unlock once row count drops below data-max-rows');

  // Mutate Repeater (add row + edit row 1 fee) AND switch Segmented to 'monthly', then form.reset()
  addBtn.dispatchEvent(new Event('click', { bubbles: true }));
  const firstFee = repList.querySelector('input[name="fee_1"]');
  firstFee.value = '99';
  firstFee.dispatchEvent(new Event('input', { bubbles: true }));

  segMonthly.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(segHidden.value, 'monthly');
  assert.equal(segMonthly.classList.contains('is-active'), true);
  assert.equal(api.forms.isDirty(form), true);

  form.reset();
  await Promise.resolve();
  flushTimers(50);

  // Repeater restored to clean initial 2 rows without double-wrapping .kiln-listbox
  assert.equal(repList.querySelectorAll('.kiln-repeater__row').length, 2);
  assert.equal(countEl.textContent, '2');
  assert.equal(addBtn.disabled, false);
  assert.equal(repList.querySelector('input[name="fee_1"]').value, '12');
  assert.equal(repList.querySelectorAll('.kiln-listbox').length, 2);
  assert.equal(repList.querySelectorAll('.kiln-listbox .kiln-listbox').length, 0, 'form.reset() must never double-wrap .kiln-listbox');

  // Segmented restored to initial 'weekly' item, hidden value, and thumb position
  assert.equal(segHidden.value, 'weekly');
  assert.equal(segWeekly.classList.contains('is-active'), true);
  assert.equal(segWeekly.getAttribute('aria-pressed'), 'true');
  assert.equal(segMonthly.classList.contains('is-active'), false);
  assert.equal(segMonthly.getAttribute('aria-pressed'), 'false');
  const segThumb = seg.querySelector('.kiln-segmented__thumb');
  assert.equal(segThumb.style.width, '76px');
  assert.equal(segThumb.style.transform, 'translateX(72px)');

  // Guarded form returns to clean state after native form.reset()
  assert.equal(api.forms.isDirty(form), false, 'Guarded form with Repeater + Segmented must return to isDirty=false after form.reset()');

  // Second reset cycle stays idempotent with zero nested .kiln-listbox wrappers
  form.reset();
  await Promise.resolve();
  flushTimers(50);
  assert.equal(repList.querySelectorAll('.kiln-listbox').length, 2);
  assert.equal(repList.querySelectorAll('.kiln-listbox .kiln-listbox').length, 0);
  assert.equal(repList.querySelectorAll('[data-kiln-repeater-remove] svg.kiln-icon').length, 2, 'Restored rows must preserve <svg class="kiln-icon">');
  assert.equal(consoleErrors.length, 0);

  // (3) @media (forced-colors: active) visibility contracts in 05-forms.css and 08-data-display.css
  const formsCss = fs.readFileSync(path.join(rootDir, 'src/css/05-forms.css'), 'utf8');
  const formsForced = formsCss.split('@media (forced-colors: active)')[1] || '';
  assert.ok(formsForced.length > 0, '05-forms.css must declare @media (forced-colors: active)');
  for (const needle of ['.kiln-checkbox', '.kiln-radio', '.kiln-switch', '.kiln-choice-card:has(', 'Highlight', 'CanvasText', 'GrayText']) {
    assert.ok(formsForced.includes(needle), `05-forms.css forced-colors block missing "${needle}"`);
  }

  const dataCss = fs.readFileSync(path.join(rootDir, 'src/css/08-data-display.css'), 'utf8');
  const dataForced = dataCss.split('@media (forced-colors: active)')[1] || '';
  assert.ok(dataForced.length > 0, '08-data-display.css must declare @media (forced-colors: active)');
  for (const needle of ['.kiln-status::before', '.kiln-indicator__dot', '.kiln-progress__bar', 'forced-color-adjust: none', 'Highlight']) {
    assert.ok(dataForced.includes(needle), `08-data-display.css forced-colors block missing "${needle}"`);
  }
});

test('Media & Lightbox zoom/pan/rotate/SVG/gallery regressions: z-index layering, tool disabled bounds, click-zoom + pan drag guard, 0x0 SVG fit, 90deg quarter fit, stage close, and native gallery tile lightbox', () => {
  const overlaysCss = fs.readFileSync(path.join(rootDir, 'src/css/10-overlays.css'), 'utf8');
  const patternsCss = fs.readFileSync(path.join(rootDir, 'src/css/11b-patterns.css'), 'utf8');

  // (1) CSS z-index layering & quarter-turn / cursor contracts
  const stageCss = overlaysCss.match(/\.kiln-lightbox__stage\s*\{([^}]*)\}/)?.[1] || '';
  const closeNavCss = overlaysCss.match(/\.kiln-lightbox__close,\s*\.kiln-lightbox__nav\s*\{([^}]*)\}/)?.[1] || '';
  const barCss = overlaysCss.match(/\.kiln-lightbox__bar\s*\{([^}]*)\}/)?.[1] || '';
  const quarterCss = overlaysCss.match(/\.kiln-lightbox__img\[data-lb-quarter="true"\]\s*\{([^}]*)\}/)?.[1] || '';
  assert.match(stageCss, /\bz-index:\s*1\s*;/, '.kiln-lightbox__stage must stay at z-index: 1 below controls');
  assert.match(closeNavCss, /\bposition:\s*fixed\s*;[\s\S]*?\bz-index:\s*2\s*;/, 'close & nav buttons must be fixed at z-index: 2 above zoomed image');
  assert.match(barCss, /\bposition:\s*fixed\s*;[\s\S]*?\bz-index:\s*2\s*;/, 'bottom toolbar must be fixed at z-index: 2 above zoomed image');
  assert.match(quarterCss, /\bmax-width:\s*calc\(100dvh\s*-\s*144px\)/, '90deg rotated image must swap max-width to viewport height budget');
  assert.match(patternsCss, /\.kiln-media-picker\.has-media\s+\.kiln-media-picker__thumb\s*\{[^}]*\bcursor:\s*zoom-in\s*;/);

  // (2) Runtime VM verification for Lightbox & Gallery
  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  const { doc, win, flushTimers, sandbox } = createRichSandbox();
  sandbox.Element = RichElement;
  win.Element = RichElement;
  win.innerWidth = 1280;
  win.innerHeight = 800;

  const origCreate = doc.createElement.bind(doc);
  let lbEl = null;
  doc.createElement = (tag) => {
    const el = origCreate(tag);
    Object.defineProperty(el, 'innerHTML', {
      configurable: true,
      get() { return this._html || ''; },
      set(val) {
        this._html = String(val);
        if (this.className === 'kiln-lightbox') {
          lbEl = this;
          this.children = [];
          const m = (t, attrs = {}) => {
            const c = origCreate(t);
            for (const [k, v] of Object.entries(attrs)) {
              if (k === 'class') c.className = v;
              else c.setAttribute(k, v);
            }
            return c;
          };
          const closeBtn = m('button', { 'data-lb-close': '', class: 'kiln-lightbox__close' });
          const prevBtn = m('button', { 'data-lb-prev': '', class: 'kiln-lightbox__nav kiln-lightbox__nav--prev' });
          const nextBtn = m('button', { 'data-lb-next': '', class: 'kiln-lightbox__nav kiln-lightbox__nav--next' });
          const stage = m('div', { class: 'kiln-lightbox__stage' });
          const img = m('img', { 'data-lb-img': '', class: 'kiln-lightbox__img', draggable: 'false' });
          stage.appendChild(img);
          const bar = m('div', { class: 'kiln-lightbox__bar' });
          bar.append(m('span', { 'data-lb-caption': '' }), m('span', { 'data-lb-counter': '' }));
          const tools = m('div', { class: 'kiln-lightbox__tools' });
          tools.append(
            m('button', { 'data-lb-zoom-out': '', class: 'kiln-lightbox__tool' }),
            m('span', { 'data-lb-scale': '' }),
            m('button', { 'data-lb-zoom-in': '', class: 'kiln-lightbox__tool' }),
            m('button', { 'data-lb-rotate': '', class: 'kiln-lightbox__tool' }),
            m('button', { 'data-lb-reset': '', class: 'kiln-lightbox__tool' }),
          );
          bar.appendChild(tools);
          this.append(closeBtn, prevBtn, stage, nextBtn, bar);
        }
      },
    });
    return el;
  };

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

  // Gallery without explicit data-kiln-lightbox on tiles (like workbench.html)
  const gallery = mk('div', { class: 'kiln-gallery-grid', 'data-kiln-gallery': '' });
  const makeTile = (src, alt) => {
    const tile = mk('div', { class: 'kiln-gallery-tile' });
    const im = mk('img', { src, alt });
    const badge = mk('span', { class: 'kiln-gallery-tile__badge' }, 'Cover');
    const act = mk('button', { type: 'button', class: 'kiln-gallery-tile__action' }, 'Set cover');
    const del = mk('button', { type: 'button', class: 'kiln-gallery-tile__del', 'aria-label': 'Delete' }, '×');
    tile.append(im, badge, act, del);
    return { tile, act, del };
  };
  const t1 = makeTile('sku-a.jpg', 'SKU A');
  const t2 = makeTile('sku-b.jpg', 'SKU B');
  gallery.append(t1.tile, t2.tile);
  root.appendChild(gallery);

  vm.runInNewContext(bundleSrc, sandbox);
  doc.body.appendChild(root);
  const api = win.KilnUI;
  api.init(root);

  // Clicking "Set cover" promotes t2 to index 0 without opening lightbox
  t2.act.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(lbEl, null, 'Clicking .kiln-gallery-tile__action must not open lightbox');

  // Clicking tile t2 directly opens multi-image lightbox in live DOM order (t2 first, t1 second)
  t2.tile.dispatchEvent(new Event('click', { bubbles: true }));
  assert.ok(lbEl, 'Clicking [data-kiln-gallery] tile must natively open lightbox');
  assert.equal(lbEl.getAttribute('aria-hidden'), 'false');

  const img = lbEl.querySelector('[data-lb-img]');
  const stage = lbEl.querySelector('.kiln-lightbox__stage');
  const caption = lbEl.querySelector('[data-lb-caption]');
  const counter = lbEl.querySelector('[data-lb-counter]');
  const scaleLabel = lbEl.querySelector('[data-lb-scale]');
  const zoomIn = lbEl.querySelector('[data-lb-zoom-in]');
  const zoomOut = lbEl.querySelector('[data-lb-zoom-out]');
  const rotateBtn = lbEl.querySelector('[data-lb-rotate]');
  const resetBtn = lbEl.querySelector('[data-lb-reset]');

  assert.equal(caption.textContent, 'SKU B');
  assert.equal(counter.textContent, '1 / 2');
  assert.equal(resetBtn.disabled, true, 'Reset tool must be disabled at baseline 100% / 0deg / 0 pan');
  assert.equal(zoomOut.disabled, false);
  assert.equal(zoomIn.disabled, false);

  // Zoom-out boundary locks at 50%
  zoomOut.dispatchEvent(new Event('click', { bubbles: true }));
  zoomOut.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(scaleLabel.textContent, '50%');
  assert.equal(zoomOut.disabled, true, 'Zoom-out must lock at 50% minimum');
  assert.equal(resetBtn.disabled, false);
  resetBtn.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(scaleLabel.textContent, '100%');
  assert.equal(resetBtn.disabled, true);

  // Single-click on image at 1x zooms to 2x (200%)
  img.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(scaleLabel.textContent, '200%');
  assert.equal(img.classList.contains('is-zoomed'), true);
  assert.equal(img.style.transform, 'scale(2) rotate(0deg)');

  // Pointer drag >=5px while zoomed pans with translate3d() and suppresses accidental backdrop click close
  img.dispatchEvent(Object.assign(new Event('pointerdown', { bubbles: true, cancelable: true }), { button: 0, clientX: 300, clientY: 300 }));
  win.dispatchEvent(Object.assign(new Event('pointermove'), { clientX: 342, clientY: 274 }));
  assert.equal(img.classList.contains('is-dragging'), true);
  assert.equal(img.style.transform, 'translate3d(42px, -26px, 0) scale(2) rotate(0deg)');
  win.dispatchEvent(new Event('pointerup'));
  assert.equal(img.classList.contains('is-dragging'), false);
  // Synthetic click landing on backdrop immediately after drag release must NOT close lightbox
  lbEl.dispatchEvent(Object.assign(new Event('click', { bubbles: true }), { detail: 1 }));
  assert.equal(lbEl.getAttribute('aria-hidden'), 'false', 'Backdrop click right after pan drag release must be suppressed');
  flushTimers(10);

  // Pure click (without drag) on zoomed image resets to 1x and clears pan offset
  img.dispatchEvent(Object.assign(new Event('pointerdown', { bubbles: true, cancelable: true }), { button: 0, clientX: 320, clientY: 320 }));
  win.dispatchEvent(new Event('pointerup'));
  img.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(scaleLabel.textContent, '100%');
  assert.equal(img.classList.contains('is-zoomed'), false);
  assert.equal(img.style.transform, 'scale(1) rotate(0deg)');

  // Quarter-turn rotation toggles data-lb-quarter="true" at -90deg / -270deg and clears at -180deg / 0deg
  rotateBtn.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(img.getAttribute('data-lb-quarter'), 'true');
  rotateBtn.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(img.hasAttribute('data-lb-quarter'), false);
  rotateBtn.dispatchEvent(new Event('click', { bubbles: true }));
  assert.equal(img.getAttribute('data-lb-quarter'), 'true');

  // Clicking .kiln-lightbox__stage whitespace closes lightbox
  stage.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  stage.dispatchEvent(Object.assign(new Event('click', { bubbles: true }), { detail: 1 }));
  assert.equal(lbEl.getAttribute('aria-hidden'), 'true', 'Clicking stage whitespace outside image must close lightbox');

  // ViewBox-only SVG collapsing to 0x0 receives computed fallback pixel dimensions & cleans up on close
  img.offsetWidth = 0;
  img.offsetHeight = 0;
  img.naturalWidth = 200;
  img.naturalHeight = 100;
  api.lightbox.open([{ src: 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20200%20100%22%3E%3C/svg%3E', caption: 'Vector Logo' }], 0, root);
  img.dispatchEvent(new Event('load'));
  assert.equal(img.dataset.lbSvgFit, '1');
  const fitW = parseInt(img.style.width, 10);
  const fitH = parseInt(img.style.height, 10);
  assert.ok(fitW >= 240 && fitH >= 120 && Math.abs(fitW / fitH - 2) < 0.05, `Expected 2:1 non-zero SVG fallback size, got ${img.style.width} x ${img.style.height}`);
  api.lightbox.close();
  assert.equal(img.dataset.lbSvgFit, undefined);
  assert.equal(img.style.width, '');
  assert.equal(img.style.height, '');
});

