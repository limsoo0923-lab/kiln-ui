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
