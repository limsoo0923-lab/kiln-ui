import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../src/js/10-app.js', import.meta.url), 'utf8');

function fixture() {
  const document = {};
  const node = () => Object.assign(new EventTarget(), {
    attrs: new Map(),
    hasAttribute(name) { return this.attrs.has(name); },
    setAttribute(name, value) { this.attrs.set(name, value); },
    toggleAttribute(name, on) { if (on) this.attrs.set(name, ''); else this.attrs.delete(name); },
    appendChild(child) { child.parentNode = this; },
    focus() { document.activeElement = this; },
    querySelectorAll() { return []; },
  });
  const app = node(), dock = node(), sidebar = node(), collapse = node(), menu = node(), drawer = node(), body = node();
  const order = node(), logs = node();
  const group = { open: false, contains: item => item === order };
  const storage = new Map();
  const f = { app, menu, dock, body, sidebar, collapse, document, group, storage, current: order };
  app.dataset = { kilnApp: 'shop.nav' };
  app.isConnected = true;
  app.matches = selector => selector === '[data-kiln-app]';
  app.contains = item => item === app;
  app.querySelector = selector => ({
    '.kiln-app__dock': dock, '.kiln-app__menu': menu, '.kiln-app-drawer': drawer,
  })[selector];
  dock.appendChild(sidebar);
  dock.querySelector = () => sidebar;
  drawer.querySelector = () => body;
  sidebar.contains = item => [order, logs, collapse].includes(item);
  sidebar.querySelector = selector => selector === '.kiln-app__collapse' ? collapse : f.current;
  sidebar.querySelectorAll = selector => selector === 'details' ? [group] : [];
  vm.runInNewContext(source, {
    document, AbortController,
    queryAllWithSelf(scope, selector) {
      const results = [];
      if (scope?.matches?.(selector)) results.push(scope);
      scope?.querySelectorAll?.(selector).forEach((el) => results.push(el));
      return results;
    },
    registerModule(init) { f.init = () => init(app); },
    registerCleanup(cleanup) { f.destroy = () => cleanup(app); },
    watchSize(element, resize) { assert.equal(element, app); f.resize = resize; },
    getComputedStyle: () => ({ getPropertyValue: () => f.mobile ? '1' : '' }),
    localStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
    overlayEngine: { drawer: {
      getActive: () => f.active,
      open(target) { f.active = target; target.dispatchEvent(new Event('kiln:modal-open')); },
      close() { f.active.dispatchEvent(new Event('kiln:modal-close')); f.active = null; },
    } },
  });
  app.removeAttribute = name => app.attrs.delete(name);
  f.init();
  return f;
}

test('app keeps one navigation, one collapse handler and the current group across reinitialization', () => {
  const f = fixture();
  assert.ok(f.group.open);
  f.group.open = false;
  f.init();
  assert.equal(f.group.open, false);
  assert.equal(f.app.hasAttribute('data-animated'), false, 'initial mount must not animate');
  f.collapse.dispatchEvent(new Event('click'));
  assert.equal(f.app.hasAttribute('data-animated'), true, 'toggle click should enable animation');
  assert.equal(f.storage.get('shop.nav'), 'compact');
  assert.equal(f.collapse.attrs.get('aria-expanded'), 'false');
  for (let i = 0; i < 20; i++) {
    f.current.focus();
    f.mobile = true;
    f.resize();
    assert.equal(f.sidebar.parentNode, f.body);
    assert.equal(f.document.activeElement, f.menu);
    f.menu.dispatchEvent(new Event('click'));
    assert.equal(f.menu.attrs.get('aria-expanded'), 'true');
    f.mobile = false;
    f.resize();
    assert.equal(f.active, null);
    assert.equal(f.document.activeElement, f.current);
    assert.equal(f.menu.attrs.get('aria-expanded'), 'false');
    f.destroy();
    assert.equal(f.sidebar.parentNode, f.dock);
    assert.equal(f.app.hasAttribute('data-animated'), false);
    f.init();
  }
  assert.ok(f.group.open);
  f.collapse.dispatchEvent(new Event('click'));
  assert.equal(f.storage.get('shop.nav'), 'full');
});

test('app compact rail manages right-side tooltips without overriding custom ones and clears them on expand/mobile/destroy', () => {
  const document = {};
  const makeNode = (text = '', hasIcon = false, attrs = {}) => {
    const el = Object.assign(new EventTarget(), {
      textContent: text,
      attrs: new Map(Object.entries(attrs)),
      hasAttribute(name) { return this.attrs.has(name); },
      getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null; },
      setAttribute(name, value) { this.attrs.set(name, String(value)); },
      removeAttribute(name) { this.attrs.delete(name); },
      toggleAttribute(name, on) { if (on) this.attrs.set(name, ''); else this.attrs.delete(name); },
      appendChild(child) { child.parentNode = this; },
      focus() { document.activeElement = this; },
      querySelector() { return hasIcon ? {} : null; },
      querySelectorAll() { return []; },
    });
    return el;
  };
  const app = makeNode(), dock = makeNode(), sidebar = makeNode(), menu = makeNode(), drawer = makeNode(), body = makeNode();
  const expandLabel = makeNode('Expand sidebar');
  const collapse = makeNode('Collapse sidebar', true);
  collapse.querySelector = sel => sel === '[data-kiln-expand]' ? expandLabel : (sel.includes('svg') ? {} : null);
  const overview = makeNode('  Overview  ', true);
  const custom = makeNode('Reports', true, { 'data-kiln-tooltip': 'Custom hint' });
  const textOnly = makeNode('No icon', false);
  const items = [overview, custom, textOnly];
  let closedFloating = 0;
  let initFn, destroyFn, resizeFn;
  let mobile = false;
  app.dataset = { kilnApp: '' };
  app.isConnected = true;
  app.clientWidth = 1024;
  app.matches = selector => selector === '[data-kiln-app]';
  app.contains = item => item === app;
  app.querySelector = selector => ({
    '.kiln-app__dock': dock, '.kiln-app__menu': menu, '.kiln-app-drawer': drawer,
  })[selector];
  dock.appendChild(sidebar);
  dock.querySelector = () => sidebar;
  drawer.querySelector = () => body;
  sidebar.contains = item => items.includes(item) || item === collapse;
  sidebar.querySelector = selector => selector === '.kiln-app__collapse' ? collapse : overview;
  sidebar.querySelectorAll = selector => selector === '.kiln-app__item' ? items : [];

  vm.runInNewContext(source, {
    document, AbortController,
    queryAllWithSelf(scope, selector) {
      return scope?.matches?.(selector) ? [scope] : [];
    },
    registerModule(init) { initFn = () => init(app); },
    registerCleanup(cleanup) { destroyFn = () => cleanup(app); },
    watchSize(_el, resize) { resizeFn = resize; },
    getComputedStyle: () => ({ getPropertyValue: () => mobile ? '1' : '' }),
    closeAllFloating() { closedFloating += 1; },
    localStorage: { getItem: () => null, setItem() {} },
    overlayEngine: { drawer: { getActive: () => null, open() {}, close() {} } },
  });

  initFn();
  assert.equal(app.hasAttribute('data-animated'), false);
  assert.equal(overview.getAttribute('data-kiln-tooltip'), null);

  collapse.dispatchEvent(new Event('click'));
  assert.equal(app.hasAttribute('data-animated'), true);
  assert.equal(closedFloating, 1);
  assert.equal(overview.getAttribute('data-kiln-tooltip'), 'Overview');
  assert.equal(overview.getAttribute('data-kiln-tooltip-placement'), 'right');
  assert.equal(custom.getAttribute('data-kiln-tooltip'), 'Custom hint');
  assert.equal(custom.getAttribute('data-kiln-tooltip-placement'), null);
  assert.equal(textOnly.getAttribute('data-kiln-tooltip'), null);
  assert.equal(collapse.getAttribute('data-kiln-tooltip'), 'Expand sidebar');
  assert.equal(collapse.getAttribute('data-kiln-tooltip-placement'), 'right');

  mobile = true;
  resizeFn();
  assert.equal(overview.getAttribute('data-kiln-tooltip'), null);
  assert.equal(collapse.getAttribute('data-kiln-tooltip'), null);
  assert.equal(custom.getAttribute('data-kiln-tooltip'), 'Custom hint');

  mobile = false;
  resizeFn();
  assert.equal(overview.getAttribute('data-kiln-tooltip'), 'Overview');
  assert.equal(collapse.getAttribute('data-kiln-tooltip'), 'Expand sidebar');

  collapse.dispatchEvent(new Event('click'));
  assert.equal(overview.getAttribute('data-kiln-tooltip'), null);
  assert.equal(collapse.getAttribute('data-kiln-tooltip'), null);

  collapse.dispatchEvent(new Event('click'));
  assert.equal(overview.getAttribute('data-kiln-tooltip'), 'Overview');
  destroyFn();
  assert.equal(overview.getAttribute('data-kiln-tooltip'), null);
  assert.equal(collapse.getAttribute('data-kiln-tooltip'), null);
  assert.equal(app.hasAttribute('data-animated'), false);
});

test('app compact rail opens submenu flyout on summary without tooltip and forwards clicks to original child item', () => {
  const createEl = (tag, text = '', attrs = {}, cls = '') => {
    const classes = new Set(cls ? cls.split(/\s+/).filter(Boolean) : []);
    const el = Object.assign(new EventTarget(), {
      tagName: tag.toUpperCase(),
      nodeType: 1,
      textContent: text,
      style: {},
      hidden: false,
      disabled: false,
      isConnected: true,
      children: [],
      childNodes: [],
      attrs: new Map(Object.entries(attrs)),
      classList: {
        add(...names) { names.forEach(n => classes.add(n)); },
        remove(...names) { names.forEach(n => classes.delete(n)); },
        contains(n) { return classes.has(n); },
      },
      hasAttribute(name) { return this.attrs.has(name); },
      getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null; },
      setAttribute(name, value) { this.attrs.set(name, String(value)); },
      removeAttribute(name) { this.attrs.delete(name); },
      toggleAttribute(name, on) { if (on) this.attrs.set(name, ''); else this.attrs.delete(name); },
      appendChild(child) { child.parentNode = this; child.parentElement = this; this.children.push(child); this.childNodes.push(child); return child; },
      remove() {
        this.isConnected = false;
        if (this.parentNode?.children) {
          this.parentNode.children = this.parentNode.children.filter(c => c !== this);
        }
      },
      contains(target) { return target === this || this.children.some(c => c.contains?.(target)); },
      cloneNode() { return createEl(tag, this.textContent, Object.fromEntries(this.attrs), this.className); },
      focus() { doc.activeElement = this; },
      click() {
        const evt = new Event('click', { bubbles: true, cancelable: true });
        Object.defineProperty(evt, 'target', { value: this });
        let node = this;
        while (node) {
          node.dispatchEvent?.(evt);
          node = node.parentNode;
        }
      },
      getBoundingClientRect() { return { left: 12, right: 51, top: 80, bottom: 120, width: 39, height: 40 }; },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      closest() { return null; },
    });
    Object.defineProperty(el, 'className', {
      enumerable: true,
      get() { return [...classes].join(' '); },
      set(val) { classes.clear(); String(val || '').split(/\s+/).filter(Boolean).forEach(n => classes.add(n)); },
    });
    return el;
  };

  const doc = Object.assign(new EventTarget(), {
    activeElement: null,
    documentElement: { clientWidth: 1280, clientHeight: 800 },
    createElement: (tag) => createEl(tag),
  });
  const portal = createEl('div', '', {}, 'kiln-portal');
  const app = createEl('div', '', { 'data-kiln-app': '' });
  app.dataset = { kilnApp: '' };
  app.clientWidth = 1024;
  app.matches = s => s === '[data-kiln-app]';
  const dock = createEl('div', '', {}, 'kiln-app__dock');
  dock.getBoundingClientRect = () => ({ left: 0, right: 64, top: 0, bottom: 600, width: 64, height: 600 });
  const sidebar = createEl('aside', '', {}, 'kiln-app__sidebar');
  const menu = createEl('button', '', {}, 'kiln-app__menu');
  const drawer = createEl('div', '', {}, 'kiln-app-drawer');
  const body = createEl('div', '', {}, 'kiln-drawer__body');
  const collapse = createEl('button', 'Collapse', {}, 'kiln-app__collapse');
  const expandLabel = createEl('span', 'Expand');
  collapse.querySelector = sel => sel === '[data-kiln-expand]' ? expandLabel : (sel.includes('svg') ? {} : null);

  const details = createEl('details');
  const summary = createEl('summary', 'Orders', {}, 'kiln-app__item');
  const childrenWrap = createEl('div', '', {}, 'kiln-app__children');
  const childA = createEl('a', 'Overview', { href: '#overview', 'aria-current': 'page' }, 'kiln-app__item');
  const childB = createEl('a', 'Order List', { href: '#orders' }, 'kiln-app__item');
  let childBClicks = 0;
  childB.addEventListener('click', () => { childBClicks += 1; });
  const leaf = createEl('a', 'Settings', { href: '#settings' }, 'kiln-app__item');
  leaf.querySelector = () => ({});

  childrenWrap.appendChild(childA);
  childrenWrap.appendChild(childB);
  details.appendChild(summary);
  details.appendChild(childrenWrap);
  sidebar.appendChild(details);
  sidebar.appendChild(leaf);
  sidebar.appendChild(collapse);
  dock.appendChild(sidebar);
  drawer.appendChild(body);
  app.appendChild(dock);
  app.appendChild(drawer);

  summary.querySelector = sel => sel.includes('svg') ? {} : null;
  summary.closest = sel => sel === 'summary.kiln-app__item' ? summary : null;
  details.querySelector = sel => sel === '.kiln-app__children' ? childrenWrap : null;
  childrenWrap.querySelectorAll = sel => sel === '.kiln-app__item' ? [childA, childB] : [];
  sidebar.querySelector = sel => sel === '.kiln-app__collapse' ? collapse : childA;
  sidebar.querySelectorAll = sel => sel === '.kiln-app__item' ? [summary, childA, childB, leaf] : (sel === 'details' ? [details] : []);
  dock.querySelector = () => sidebar;
  drawer.querySelector = () => body;
  app.querySelector = sel => ({ '.kiln-app__dock': dock, '.kiln-app__menu': menu, '.kiln-app-drawer': drawer })[sel] || null;

  let initFn, destroyFn;
  vm.runInNewContext(source, {
    document: doc,
    window: { innerWidth: 1280, innerHeight: 800, addEventListener() {}, removeEventListener() {} },
    AbortController,
    getPortal: () => portal,
    syncPortalTheme() {},
    reducedMotion: () => true,
    registerFloatingController() {},
    queryAllWithSelf: (scope, sel) => scope?.matches?.(sel) ? [scope] : [],
    registerModule: init => { initFn = () => init(app); },
    registerCleanup: cleanup => { destroyFn = () => cleanup(app); },
    watchSize() {},
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    localStorage: { getItem: () => null, setItem() {} },
    overlayEngine: { drawer: { getActive: () => null, open() {}, close() {} } },
  });

  initFn();
  collapse.click();

  // Summary with children must NOT receive an automatic tooltip; leaf & collapse MUST
  assert.equal(summary.getAttribute('data-kiln-tooltip'), null);
  assert.equal(leaf.getAttribute('data-kiln-tooltip'), 'Settings');
  assert.equal(collapse.getAttribute('data-kiln-tooltip'), 'Expand');

  // Clicking summary in compact desktop mode prevents <details> toggle and opens flyout
  const clickEvt = new Event('click', { bubbles: true, cancelable: true });
  Object.defineProperty(clickEvt, 'target', { value: summary });
  sidebar.dispatchEvent(clickEvt);
  assert.equal(clickEvt.defaultPrevented, true);
  assert.equal(summary.hasAttribute('data-flyout-open'), true);
  const flyout = portal.children.find(c => c.classList.contains('kiln-app-flyout'));
  assert.ok(flyout && flyout.hidden === false, 'Flyout must be visible in portal');

  const listWrap = flyout.children.find(c => c.className === 'kiln-app-flyout__list');
  assert.equal(listWrap.children.length, 2);
  listWrap.children[1].click();
  assert.equal(childBClicks, 1, 'Clicking flyout proxy must forward click to original item');
  assert.equal(flyout.hidden, true, 'Flyout must close after selection');
  assert.equal(summary.hasAttribute('data-flyout-open'), false);

  // Reopen then destroy cleans up flyout node
  const clickEvt2 = new Event('click', { bubbles: true, cancelable: true });
  Object.defineProperty(clickEvt2, 'target', { value: summary });
  sidebar.dispatchEvent(clickEvt2);
  assert.equal(flyout.hidden, false);
  destroyFn();
  assert.equal(flyout.isConnected, false);
});

test('app compact rail flyout ignores mouseleave from summary descendants and cancels hide on flyout hover', () => {
  const createEl = (tag, text = '', attrs = {}, cls = '') => {
    const classes = new Set(cls ? cls.split(/\s+/).filter(Boolean) : []);
    const el = Object.assign(new EventTarget(), {
      tagName: tag.toUpperCase(),
      nodeType: 1,
      textContent: text,
      style: {},
      hidden: false,
      disabled: false,
      isConnected: true,
      children: [],
      childNodes: [],
      attrs: new Map(Object.entries(attrs)),
      classList: {
        add(...names) { names.forEach(n => classes.add(n)); },
        remove(...names) { names.forEach(n => classes.delete(n)); },
        contains(n) { return classes.has(n); },
      },
      hasAttribute(name) { return this.attrs.has(name); },
      getAttribute(name) { return this.attrs.has(name) ? this.attrs.get(name) : null; },
      setAttribute(name, value) { this.attrs.set(name, String(value)); },
      removeAttribute(name) { this.attrs.delete(name); },
      toggleAttribute(name, on) { if (on) this.attrs.set(name, ''); else this.attrs.delete(name); },
      appendChild(child) { child.parentNode = this; child.parentElement = this; this.children.push(child); this.childNodes.push(child); return child; },
      contains(target) { return target === this || this.children.some(c => c.contains?.(target)); },
      cloneNode() { return createEl(tag, this.textContent, Object.fromEntries(this.attrs), this.className); },
      focus() {},
      click() {
        const evt = new Event('click', { bubbles: true, cancelable: true });
        Object.defineProperty(evt, 'target', { value: this });
        let node = this;
        while (node) {
          node.dispatchEvent?.(evt);
          node = node.parentNode;
        }
      },
      getBoundingClientRect() { return { left: 12, right: 51, top: 80, bottom: 120, width: 39, height: 40 }; },
      querySelector() { return null; },
      querySelectorAll() { return []; },
      closest() { return null; },
      matches() { return false; },
    });
    Object.defineProperty(el, 'className', {
      enumerable: true,
      get() { return [...classes].join(' '); },
      set(val) { classes.clear(); String(val || '').split(/\s+/).filter(Boolean).forEach(n => classes.add(n)); },
    });
    return el;
  };

  let timerId = 0;
  const timers = new Map();
  const fakeSetTimeout = (fn, ms) => { const id = ++timerId; timers.set(id, { fn, ms }); return id; };
  const fakeClearTimeout = (id) => { timers.delete(id); };
  const flushTimers = (maxMs = 500) => {
    for (const [id, entry] of [...timers]) {
      if (entry.ms <= maxMs) {
        timers.delete(id);
        entry.fn();
      }
    }
  };

  const doc = Object.assign(new EventTarget(), {
    activeElement: null,
    documentElement: { clientWidth: 1280, clientHeight: 800 },
    createElement: (tag) => createEl(tag),
  });
  const portal = createEl('div', '', {}, 'kiln-portal');
  const app = createEl('div', '', { 'data-kiln-app': '' });
  app.dataset = { kilnApp: '' };
  app.clientWidth = 1024;
  app.matches = s => s === '[data-kiln-app]';
  const dock = createEl('div', '', {}, 'kiln-app__dock');
  dock.getBoundingClientRect = () => ({ left: 0, right: 64, top: 0, bottom: 600, width: 64, height: 600 });
  const sidebar = createEl('aside', '', {}, 'kiln-app__sidebar');
  const menu = createEl('button', '', {}, 'kiln-app__menu');
  const drawer = createEl('div', '', {}, 'kiln-app-drawer');
  const body = createEl('div', '', {}, 'kiln-drawer__body');
  const collapse = createEl('button', 'Collapse', {}, 'kiln-app__collapse');
  const details = createEl('details');
  const summary = createEl('summary', 'Orders', {}, 'kiln-app__item');
  const innerSvg = createEl('svg', '', {}, 'kiln-icon');
  summary.appendChild(innerSvg);
  const childrenWrap = createEl('div', '', {}, 'kiln-app__children');
  const childA = createEl('a', 'Overview', { href: '#overview' }, 'kiln-app__item');
  childrenWrap.appendChild(childA);
  details.appendChild(summary);
  details.appendChild(childrenWrap);
  sidebar.appendChild(details);
  sidebar.appendChild(collapse);
  dock.appendChild(sidebar);
  drawer.appendChild(body);
  app.appendChild(dock);
  app.appendChild(drawer);

  summary.matches = sel => sel.includes('summary.kiln-app__item');
  summary.closest = sel => sel === 'summary.kiln-app__item' ? summary : null;
  summary.querySelector = sel => sel.includes('svg') ? innerSvg : null;
  innerSvg.closest = sel => sel === 'summary.kiln-app__item' ? summary : null;
  details.querySelector = sel => sel === '.kiln-app__children' ? childrenWrap : null;
  childrenWrap.querySelectorAll = sel => sel === '.kiln-app__item' ? [childA] : [];
  sidebar.querySelector = sel => sel === '.kiln-app__collapse' ? collapse : childA;
  sidebar.querySelectorAll = sel => {
    if (sel === 'summary.kiln-app__item') return [summary];
    if (sel === '.kiln-app__item') return [summary, childA];
    if (sel === 'details') return [details];
    return [];
  };
  dock.querySelector = () => sidebar;
  drawer.querySelector = () => body;
  app.querySelector = sel => ({ '.kiln-app__dock': dock, '.kiln-app__menu': menu, '.kiln-app-drawer': drawer })[sel] || null;

  let initFn;
  let closedFloating = 0;
  vm.runInNewContext(source, {
    document: doc,
    window: { innerWidth: 1280, innerHeight: 800, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: true }) },
    setTimeout: fakeSetTimeout,
    clearTimeout: fakeClearTimeout,
    AbortController,
    getPortal: () => portal,
    syncPortalTheme() {},
    reducedMotion: () => true,
    registerFloatingController() {},
    closeAllFloating() { closedFloating += 1; },
    queryAllWithSelf: (scope, sel) => scope?.matches?.(sel) ? [scope] : [],
    registerModule: init => { initFn = () => init(app); },
    registerCleanup() {},
    watchSize() {},
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    localStorage: { getItem: () => null, setItem() {} },
    overlayEngine: { drawer: { getActive: () => null, open() {}, close() {} } },
  });

  initFn();
  collapse.click();

  // Hover summary -> after 70ms intent delay flyout opens and closes other floating layers
  const beforeCloseAll = closedFloating;
  const enterSum = new Event('mouseenter');
  Object.defineProperty(enterSum, 'target', { value: summary });
  sidebar.dispatchEvent(enterSum);
  flushTimers(80);
  const flyout = portal.children.find(c => c.classList.contains('kiln-app-flyout'));
  assert.ok(flyout && flyout.hidden === false);
  assert.equal(closedFloating, beforeCloseAll + 1, 'Cold-opening flyout must call closeAllFloating()');

  // Leaving inner SVG must NOT close flyout
  const leaveSvg = new Event('mouseleave');
  Object.defineProperty(leaveSvg, 'target', { value: innerSvg });
  sidebar.dispatchEvent(leaveSvg);
  flushTimers(400);
  assert.equal(flyout.hidden, false, 'Leaving descendant SVG must not schedule flyout close');
  assert.equal(summary.hasAttribute('data-flyout-open'), true);

  // Clicking summary right after hover-open pins it open; second click closes it
  const pinClick = new Event('click', { bubbles: true, cancelable: true });
  Object.defineProperty(pinClick, 'target', { value: summary });
  sidebar.dispatchEvent(pinClick);
  assert.equal(flyout.hidden, false, 'Click after hover-open must keep flyout open');
  const closeClick = new Event('click', { bubbles: true, cancelable: true });
  Object.defineProperty(closeClick, 'target', { value: summary });
  sidebar.dispatchEvent(closeClick);
  assert.equal(flyout.hidden, true, 'Second click on pinned flyout must close it');

  // Reopen via hover, verify flyout internal scroll keeps open while outer scroll closes
  const enterSum2 = new Event('mouseenter');
  Object.defineProperty(enterSum2, 'target', { value: summary });
  sidebar.dispatchEvent(enterSum2);
  flushTimers(80);
  assert.equal(flyout.hidden, false);
  const listWrap = flyout.children.find(c => c.classList.contains('kiln-app-flyout__list'));
  const innerScroll = new Event('scroll');
  Object.defineProperty(innerScroll, 'target', { value: listWrap });
  doc.dispatchEvent(innerScroll);
  assert.equal(flyout.hidden, false, 'Scrolling inside flyout list must keep flyout open');
  const outerScroll = new Event('scroll');
  Object.defineProperty(outerScroll, 'target', { value: doc });
  doc.dispatchEvent(outerScroll);
  assert.equal(flyout.hidden, true, 'Scrolling outside container must close flyout');

  // Reopen via hover, leave summary schedules hide, entering flyout cancels it
  const enterSum3 = new Event('mouseenter');
  Object.defineProperty(enterSum3, 'target', { value: summary });
  sidebar.dispatchEvent(enterSum3);
  flushTimers(80);
  const leaveSum = new Event('mouseleave');
  Object.defineProperty(leaveSum, 'target', { value: summary });
  sidebar.dispatchEvent(leaveSum);
  flyout.dispatchEvent(new Event('mouseenter'));
  flushTimers(400);
  assert.equal(flyout.hidden, false, 'Entering flyout must cancel scheduled close');

  // Leaving flyout closes after grace period
  flyout.dispatchEvent(new Event('mouseleave'));
  flushTimers(400);
  assert.equal(flyout.hidden, true);

  // Expanding sidebar clears stale aria-expanded on summary
  assert.equal(summary.getAttribute('aria-expanded'), 'false');
  collapse.click();
  assert.equal(summary.getAttribute('aria-expanded'), null, 'Expanded sidebar must not leave stale aria-expanded on summary');
});

const php = spawnSync('php', ['-v']);
test('Web and WP share one order template, escape endpoint attributes and keep host navigation outside', {
  skip: php.error?.code === 'ENOENT' && 'PHP CLI unavailable',
}, () => {
  const run = spawnSync('php', ['-r', String.raw`
    require 'orders.php';
    KilnUIExample\render_orders('/sprite.svg', '/orders-api?test="><script>', false);
    echo '<!--host-->';
    KilnUIExample\render_orders('/sprite.svg', '/wp-admin/admin-ajax.php?action=kiln_orders', false, 'example');
  `], { cwd: new URL('../docs/examples/', import.meta.url), encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  const [web, wp] = run.stdout.split('<!--host-->');
  assert.equal(web.match(/<template.*?<\/template>/s)[0], wp.match(/<template.*?<\/template>/s)[0]);
  assert.doesNotMatch(web + wp, /kiln-app__|name="page"|<script>/);
  assert.match(wp, /action=kiln_orders/);
  assert.match(web, /&quot;&gt;&lt;script&gt;/);
});

test('app dock uses overflow:clip so sticky sidebar stays pinned on scroll', () => {
  const srcCss = fs.readFileSync(new URL('../src/css/09b-app.css', import.meta.url), 'utf8');
  const distCss = fs.readFileSync(new URL('../dist/css/kiln-ui.css', import.meta.url), 'utf8');
  for (const [label, sheet] of [['src/css/09b-app.css', srcCss], ['dist/css/kiln-ui.css', distCss]]) {
    const dockRule = sheet.match(/\.kiln-app__dock\s*\{[^}]*\}/)?.[0] || '';
    assert.match(dockRule, /overflow:\s*clip\b/, `${label}: .kiln-app__dock must use overflow: clip so descendant position: sticky works`);
    assert.doesNotMatch(dockRule, /overflow:\s*hidden\b/, `${label}: .kiln-app__dock must not use overflow: hidden`);
    const sidebarRule = sheet.match(/\.kiln-app__dock\s+\.kiln-app__sidebar\s*\{[^}]*\}/)?.[0] || '';
    assert.match(sidebarRule, /position:\s*sticky\b/, `${label}: .kiln-app__dock .kiln-app__sidebar must stay sticky`);
  }
});
