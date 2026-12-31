import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function makeClassList(el) {
  const set = new Set();
  return {
    add: (...names) => names.forEach((n) => n && set.add(n)),
    remove: (...names) => names.forEach((n) => set.delete(n)),
    contains: (name) => set.has(name),
    toggle: (name, force) => {
      if (force === undefined) {
        if (set.has(name)) { set.delete(name); return false; }
        set.add(name);
        return true;
      }
      if (force) { set.add(name); return true; }
      set.delete(name);
      return false;
    },
    toString: () => [...set].join(' '),
    [Symbol.iterator]: () => set[Symbol.iterator](),
    _set: set,
  };
}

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
    } else if (rem.startsWith(':not(')) {
      const notMatch = /^:not\(([^)]+)\)/.exec(rem);
      if (!notMatch) return false;
      if (matchSimplePart(el, notMatch[1])) return false;
      rem = rem.slice(notMatch[0].length);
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

class DomElement extends EventTarget {
  constructor(tagName = 'div', ownerDoc = null) {
    super();
    this.tagName = tagName.toUpperCase();
    this.nodeType = 1;
    this.ownerDocument = ownerDoc;
    this.attrs = new Map();
    this.classList = makeClassList(this);
    this.style = {
      setProperty(k, v) { this[k] = String(v); },
      removeProperty(k) { delete this[k]; },
      getPropertyValue(k) { return this[k] || ''; },
    };
    this.children = [];
    this.parentNode = null;
    this.isConnected = false;
    this.hidden = false;
    this.disabled = false;
    this.checked = false;
    this.defaultChecked = false;
    this.indeterminate = false;
    this.value = '';
    this.type = '';
    this.id = '';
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
    });
  }

  get parentElement() {
    return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null;
  }

  get className() {
    return this.classList.toString();
  }

  set className(val) {
    this.classList._set.clear();
    String(val || '').split(/\s+/).filter(Boolean).forEach((c) => this.classList.add(c));
  }

  get textContent() {
    if (this.children.length === 0) return this._text;
    return this._text + this.children.map((c) => c.textContent || '').join('');
  }

  set textContent(v) {
    this.children = [];
    this._text = String(v ?? '');
  }

  hasAttribute(name) {
    return this.attrs.has(name);
  }

  getAttribute(name) {
    return this.attrs.has(name) ? this.attrs.get(name) : null;
  }

  setAttribute(name, value) {
    const str = String(value);
    this.attrs.set(name, str);
    if (name === 'id') this.id = str;
    if (name === 'type') this.type = str;
    if (name === 'value') this.value = str;
    if (name === 'class') this.className = str;
    if (name === 'hidden') this.hidden = true;
    if (name === 'disabled') this.disabled = true;
    if (name === 'checked') { this.checked = true; this.defaultChecked = true; }
  }

  removeAttribute(name) {
    this.attrs.delete(name);
    if (name === 'hidden') this.hidden = false;
    if (name === 'disabled') this.disabled = false;
  }

  appendChild(child) {
    if (child.parentNode) child.remove();
    child.parentNode = this;
    this.children.push(child);
    const setConnected = (node, val) => {
      node.isConnected = val;
      node.children.forEach((c) => setConnected(c, val));
    };
    setConnected(child, this.isConnected);
    return child;
  }

  remove() {
    if (this.parentNode && Array.isArray(this.parentNode.children)) {
      const idx = this.parentNode.children.indexOf(this);
      if (idx >= 0) this.parentNode.children.splice(idx, 1);
    }
    this.parentNode = null;
    const setDisconnected = (node) => {
      node.isConnected = false;
      node.children.forEach(setDisconnected);
    };
    setDisconnected(this);
  }

  contains(other) {
    let cur = other;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentNode;
    }
    return false;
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

  getBoundingClientRect() {
    return { top: 0, left: 0, width: 240, height: 80, right: 240, bottom: 80 };
  }

  focus() {
    if (this.ownerDocument) {
      this.ownerDocument.activeElement = this;
      this.dispatchEvent(new Event('focusin', { bubbles: true }));
    }
  }

  click() {
    if (this.tagName === 'INPUT' && this.type === 'checkbox') {
      if (this.disabled) return;
      this.checked = !this.checked;
      this.indeterminate = false;
      this.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
      this.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }
    this.dispatchEvent(new Event('click', { bubbles: true, cancelable: true }));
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

function createTreeRuntime({ reducedMotion = true, withAnimate = false } = {}) {
  const doc = new EventTarget();
  const documentElement = new DomElement('html', doc);
  const body = new DomElement('body', doc);
  documentElement.isConnected = true;
  documentElement.appendChild(body);
  documentElement.parentNode = doc;

  const animations = [];
  Object.assign(doc, {
    body,
    documentElement,
    activeElement: null,
    readyState: 'complete',
    createElement: (tag) => {
      const el = new DomElement(tag, doc);
      if (withAnimate) {
        el.animate = (frames, opts) => {
          const anim = {
            frames,
            opts,
            cancelled: false,
            finished: false,
            onfinish: null,
            oncancel: null,
            cancel() {
              this.cancelled = true;
              this.oncancel?.();
            },
            finish() {
              this.finished = true;
              this.onfinish?.();
            },
          };
          animations.push(anim);
          return anim;
        };
      }
      return el;
    },
    createElementNS: (_ns, tag) => new DomElement(tag, doc),
    querySelector: (sel) => documentElement.querySelector(sel),
    querySelectorAll: (sel) => documentElement.querySelectorAll(sel),
    getElementById: (id) => documentElement.querySelector(`#${id}`),
  });

  const win = Object.assign(new EventTarget(), {
    innerWidth: 1280,
    innerHeight: 800,
    KilnUIHost: {},
    requestAnimationFrame: (cb) => cb(),
    setTimeout,
    clearTimeout,
    matchMedia: (q) => ({
      matches: q === '(prefers-reduced-motion: reduce)' ? reducedMotion : false,
    }),
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
  });

  const sandbox = {
    window: win,
    document: doc,
    Element: DomElement,
    HTMLElement: DomElement,
    HTMLInputElement: DomElement,
    Document: Object,
    Event,
    CustomEvent,
    AbortController,
    ResizeObserver: class { observe() {} disconnect() {} },
    MutationObserver: class { observe() {} disconnect() {} },
    URL,
    console,
    setTimeout,
    clearTimeout,
    queueMicrotask,
  };

  const bundleSrc = fs.readFileSync(path.join(rootDir, 'dist/js/kiln-ui.js'), 'utf8');
  vm.runInNewContext(bundleSrc, sandbox);
  return { doc, win, KilnUI: win.KilnUI, animations };
}

function makeKeyEvent(key, extra = {}) {
  const ev = new Event('keydown', { bubbles: true, cancelable: true });
  Object.defineProperty(ev, 'key', { value: key });
  Object.assign(ev, extra);
  return ev;
}

function buildItem(doc, {
  value,
  label,
  expanded,
  checkable = false,
  checked = false,
  disabled = false,
  checkDisabled = false,
  selected = false,
  nodeTag = null,
  metaButton = false,
  children = [],
}) {
  const li = doc.createElement('li');
  li.className = 'kiln-tree__item';
  li.setAttribute('role', 'treeitem');
  if (value !== undefined) li.setAttribute('data-value', value);
  if (expanded !== undefined) li.setAttribute('aria-expanded', String(expanded));
  if (disabled) li.setAttribute('aria-disabled', 'true');
  if (selected) li.classList.add('is-selected');

  const row = doc.createElement('div');
  row.className = 'kiln-tree__row';
  li.appendChild(row);

  let toggle = null;
  if (children.length > 0) {
    toggle = doc.createElement('button');
    toggle.type = 'button';
    toggle.setAttribute('type', 'button');
    toggle.className = 'kiln-tree__toggle';
    toggle.setAttribute('aria-label', 'Toggle');
    row.appendChild(toggle);
  } else {
    const spacer = doc.createElement('span');
    spacer.className = 'kiln-tree__spacer';
    spacer.setAttribute('aria-hidden', 'true');
    row.appendChild(spacer);
  }

  let checkbox = null;
  if (checkable) {
    checkbox = doc.createElement('input');
    checkbox.setAttribute('type', 'checkbox');
    checkbox.className = 'kiln-checkbox kiln-tree__check';
    checkbox.setAttribute('value', value || '');
    if (checked) checkbox.setAttribute('checked', '');
    if (checkDisabled) checkbox.setAttribute('disabled', '');
    row.appendChild(checkbox);
  }

  let labelEl;
  if (nodeTag) {
    labelEl = doc.createElement(nodeTag);
    labelEl.className = 'kiln-tree__node';
    if (nodeTag === 'button') labelEl.setAttribute('type', 'button');
    if (nodeTag === 'a') labelEl.setAttribute('href', `#${value}`);
  } else {
    labelEl = doc.createElement('span');
    labelEl.className = 'kiln-tree__label';
  }
  labelEl.textContent = label;
  row.appendChild(labelEl);

  let actionBtn = null;
  if (metaButton) {
    const meta = doc.createElement('span');
    meta.className = 'kiln-tree__meta';
    actionBtn = doc.createElement('button');
    actionBtn.setAttribute('type', 'button');
    actionBtn.className = 'kiln-btn kiln-btn--sm';
    actionBtn.textContent = 'Edit';
    meta.appendChild(actionBtn);
    row.appendChild(meta);
  }

  let group = null;
  if (children.length > 0) {
    group = doc.createElement('ul');
    group.className = 'kiln-tree__group';
    group.setAttribute('role', 'group');
    if (expanded === false) group.hidden = true;
    children.forEach((child) => group.appendChild(child.li));
    li.appendChild(group);
  }

  return { li, row, toggle, checkbox, labelEl, actionBtn, group };
}

test('Tree: expand/collapse via toggle and row click, disabled guard, custom meta button ignored, and kiln:tree-toggle', () => {
  const { doc, KilnUI } = createTreeRuntime();
  const tree = doc.createElement('ul');
  tree.className = 'kiln-tree kiln-tree--bordered kiln-tree--lined';
  tree.setAttribute('data-kiln-tree', '');

  const leafA = buildItem(doc, { value: 'orders.list', label: 'Order list' });
  const leafB = buildItem(doc, { value: 'orders.refund', label: 'Refunds' });
  const branch = buildItem(doc, {
    value: 'orders',
    label: 'Orders',
    expanded: false,
    metaButton: true,
    children: [leafA, leafB],
  });
  const disabledBranch = buildItem(doc, {
    value: 'locked',
    label: 'Locked',
    expanded: false,
    disabled: true,
    children: [buildItem(doc, { value: 'locked.a', label: 'Hidden' })],
  });

  tree.appendChild(branch.li);
  tree.appendChild(disabledBranch.li);
  doc.body.appendChild(tree);

  const toggles = [];
  tree.addEventListener('kiln:tree-toggle', (e) => toggles.push(e.detail));

  KilnUI.init(doc);
  assert.equal(tree.getAttribute('role'), 'tree');
  assert.equal(branch.group.hidden, true);
  assert.equal(branch.li.getAttribute('aria-expanded'), 'false');

  // Clicking custom meta action button must NOT expand branch
  branch.actionBtn.click();
  assert.equal(branch.li.getAttribute('aria-expanded'), 'false');
  assert.equal(toggles.length, 0);

  // Clicking toggle button expands branch and emits kiln:tree-toggle
  branch.toggle.click();
  assert.equal(branch.li.getAttribute('aria-expanded'), 'true');
  assert.equal(branch.group.hidden, false);
  assert.equal(toggles.length, 1);
  assert.equal(toggles[0].item, branch.li);
  assert.equal(toggles[0].value, 'orders');
  assert.equal(toggles[0].expanded, true);

  // Clicking branch label/row collapses branch in non-selectable tree
  branch.labelEl.click();
  assert.equal(branch.li.getAttribute('aria-expanded'), 'false');
  assert.equal(branch.group.hidden, true);
  assert.equal(toggles.length, 2);
  assert.equal(toggles[1].expanded, false);

  // Disabled branch ignores toggle click
  disabledBranch.toggle.click();
  assert.equal(disabledBranch.li.getAttribute('aria-expanded'), 'false');
  assert.equal(toggles.length, 2);
});

test('Tree: WAAPI smooth expand/collapse is mid-flight interruptible', () => {
  const { doc, KilnUI, animations } = createTreeRuntime({ reducedMotion: false, withAnimate: true });
  const tree = doc.createElement('ul');
  tree.className = 'kiln-tree';
  tree.setAttribute('data-kiln-tree', '');

  const child = buildItem(doc, { value: 'c1', label: 'Child 1' });
  const branch = buildItem(doc, { value: 'p1', label: 'Parent 1', expanded: true, children: [child] });
  tree.appendChild(branch.li);
  doc.body.appendChild(tree);
  KilnUI.init(doc);

  // Collapse triggers closing animation with .is-closing
  branch.toggle.click();
  assert.equal(branch.li.getAttribute('aria-expanded'), 'false');
  assert.equal(branch.li.classList.contains('is-closing'), true);
  assert.equal(branch.group.hidden, false);
  assert.equal(animations.length, 1);

  // Interrupt mid-flight by clicking toggle again to reopen
  branch.toggle.click();
  assert.equal(animations[0].cancelled, true);
  assert.equal(branch.li.classList.contains('is-closing'), false);
  assert.equal(branch.li.getAttribute('aria-expanded'), 'true');
  assert.equal(branch.group.hidden, false);
  assert.equal(animations.length, 2);

  // Finish open animation cleanly
  animations[1].finish();
  assert.equal(branch.group.style.overflow, '');

  // Collapse and let animation finish -> group hidden
  branch.toggle.click();
  animations[2].finish();
  assert.equal(branch.group.hidden, true);
  assert.equal(branch.li.classList.contains('is-closing'), false);
});

test('Tree: WAI-ARIA roving tabindex keyboard navigation (ArrowDown/Up/Right/Left/Home/End/Space/Enter)', () => {
  const { doc, KilnUI } = createTreeRuntime();
  const tree = doc.createElement('ul');
  tree.className = 'kiln-tree';
  tree.setAttribute('data-kiln-tree', '');

  const child1 = buildItem(doc, { value: 'a.1', label: 'A1' });
  const child2 = buildItem(doc, { value: 'a.2', label: 'A2' });
  const branchA = buildItem(doc, { value: 'a', label: 'Branch A', expanded: false, children: [child1, child2] });
  const leafB = buildItem(doc, { value: 'b', label: 'Leaf B' });
  tree.appendChild(branchA.li);
  tree.appendChild(leafB.li);
  doc.body.appendChild(tree);

  KilnUI.init(doc);

  // Initial roving tabindex: first visible item gets "0", all others "-1"
  assert.equal(branchA.li.getAttribute('tabindex'), '0');
  assert.equal(child1.li.getAttribute('tabindex'), '-1');
  assert.equal(child2.li.getAttribute('tabindex'), '-1');
  assert.equal(leafB.li.getAttribute('tabindex'), '-1');

  // ArrowDown skips collapsed children and moves to Leaf B
  branchA.li.focus();
  branchA.li.dispatchEvent(makeKeyEvent('ArrowDown'));
  assert.equal(doc.activeElement, leafB.li);
  assert.equal(leafB.li.getAttribute('tabindex'), '0');
  assert.equal(branchA.li.getAttribute('tabindex'), '-1');

  // ArrowUp returns to Branch A
  leafB.li.dispatchEvent(makeKeyEvent('ArrowUp'));
  assert.equal(doc.activeElement, branchA.li);

  // First ArrowRight expands closed Branch A (keeps focus on Branch A)
  branchA.li.dispatchEvent(makeKeyEvent('ArrowRight'));
  assert.equal(branchA.li.getAttribute('aria-expanded'), 'true');
  assert.equal(branchA.group.hidden, false);
  assert.equal(doc.activeElement, branchA.li);

  // Second ArrowRight moves focus to first child A1
  branchA.li.dispatchEvent(makeKeyEvent('ArrowRight'));
  assert.equal(doc.activeElement, child1.li);
  assert.equal(child1.li.getAttribute('tabindex'), '0');

  // End jumps to last visible item (Leaf B)
  child1.li.dispatchEvent(makeKeyEvent('End'));
  assert.equal(doc.activeElement, leafB.li);

  // Home jumps to first visible item (Branch A)
  leafB.li.dispatchEvent(makeKeyEvent('Home'));
  assert.equal(doc.activeElement, branchA.li);

  // ArrowDown from open Branch A visits A1 -> A2
  branchA.li.dispatchEvent(makeKeyEvent('ArrowDown'));
  assert.equal(doc.activeElement, child1.li);
  child1.li.dispatchEvent(makeKeyEvent('ArrowDown'));
  assert.equal(doc.activeElement, child2.li);

  // ArrowRight on leaf is a safe no-op
  child2.li.focus();
  child2.li.dispatchEvent(makeKeyEvent('ArrowRight'));
  assert.equal(doc.activeElement, child2.li);

  // ArrowLeft on leaf A2 moves focus to parent Branch A
  child2.li.dispatchEvent(makeKeyEvent('ArrowLeft'));
  assert.equal(doc.activeElement, branchA.li);

  // ArrowLeft on open Branch A collapses it
  branchA.li.dispatchEvent(makeKeyEvent('ArrowLeft'));
  assert.equal(branchA.li.getAttribute('aria-expanded'), 'false');
  assert.equal(branchA.group.hidden, true);
  assert.equal(doc.activeElement, branchA.li);

  // Enter toggles branch in non-selectable mode
  branchA.li.dispatchEvent(makeKeyEvent('Enter'));
  assert.equal(branchA.li.getAttribute('aria-expanded'), 'true');

  // If collapsing branch hides the active tabindex="0" child, tabindex="0" recovers onto branch
  branchA.li.dispatchEvent(makeKeyEvent('ArrowDown'));
  assert.equal(child1.li.getAttribute('tabindex'), '0');
  branchA.toggle.click();
  assert.equal(branchA.li.getAttribute('tabindex'), '0');
  assert.equal(child1.li.getAttribute('tabindex'), '-1');
});

test('Tree: tri-state checkbox cascade, initial DOM sync, disabled descendants, Space toggle & form.reset()', async () => {
  const { doc, KilnUI } = createTreeRuntime();
  const form = doc.createElement('form');
  const tree = doc.createElement('ul');
  tree.className = 'kiln-tree';
  tree.setAttribute('data-kiln-tree', '');
  tree.setAttribute('data-kiln-tree-checkable', '');

  const permRead = buildItem(doc, { value: 'orders.read', label: 'Read', checkable: true, checked: true });
  const permWrite = buildItem(doc, { value: 'orders.write', label: 'Write', checkable: true, checked: false });
  const permExport = buildItem(doc, { value: 'orders.export', label: 'Export', checkable: true, checked: true, checkDisabled: true });
  const ordersGroup = buildItem(doc, {
    value: 'orders',
    label: 'Orders',
    expanded: true,
    checkable: true,
    checked: false,
    children: [permRead, permWrite, permExport],
  });

  const userRead = buildItem(doc, { value: 'users.read', label: 'Read Users', checkable: true, checked: true });
  const usersGroup = buildItem(doc, {
    value: 'users',
    label: 'Users',
    expanded: true,
    checkable: true,
    checked: false,
    children: [userRead],
  });

  const rootPerm = buildItem(doc, {
    value: 'all',
    label: 'All Permissions',
    expanded: true,
    checkable: true,
    checked: false,
    children: [ordersGroup, usersGroup],
  });

  tree.appendChild(rootPerm.li);
  form.appendChild(tree);
  doc.body.appendChild(form);

  const changes = [];
  tree.addEventListener('kiln:tree-change', (e) => changes.push(e.detail));

  KilnUI.init(doc);

  // Initial DOM sync:
  // - usersGroup has 1/1 child checked -> checked=true, indeterminate=false
  // - ordersGroup has 2/3 children checked -> checked=false, indeterminate=true
  // - rootPerm has 1 checked + 1 indeterminate -> checked=false, indeterminate=true
  assert.equal(usersGroup.checkbox.checked, true);
  assert.equal(usersGroup.checkbox.indeterminate, false);
  assert.equal(usersGroup.li.getAttribute('aria-checked'), 'true');

  assert.equal(ordersGroup.checkbox.checked, false);
  assert.equal(ordersGroup.checkbox.indeterminate, true);
  assert.equal(ordersGroup.li.getAttribute('aria-checked'), 'mixed');

  assert.equal(rootPerm.checkbox.checked, false);
  assert.equal(rootPerm.checkbox.indeterminate, true);
  assert.equal(rootPerm.li.getAttribute('aria-checked'), 'mixed');

  // Checking permWrite makes ordersGroup AND rootPerm fully checked
  permWrite.checkbox.click();
  assert.equal(ordersGroup.checkbox.checked, true);
  assert.equal(ordersGroup.checkbox.indeterminate, false);
  assert.equal(rootPerm.checkbox.checked, true);
  assert.equal(rootPerm.checkbox.indeterminate, false);
  assert.equal(changes.length, 1);
  assert.deepEqual([...changes[0].leafValues], ['orders.read', 'orders.write', 'orders.export', 'users.read']);
  assert.deepEqual([...changes[0].checkedValues], ['all', 'orders', 'orders.read', 'orders.write', 'orders.export', 'users', 'users.read']);
  assert.equal(changes[0].target, permWrite.checkbox);

  // Unchecking rootPerm cascades down to all non-disabled checkboxes, preserving disabled permExport=true
  // Because permExport remains checked, ordersGroup and rootPerm truthfully resolve to indeterminate!
  rootPerm.checkbox.click();
  assert.equal(permRead.checkbox.checked, false);
  assert.equal(permWrite.checkbox.checked, false);
  assert.equal(userRead.checkbox.checked, false);
  assert.equal(permExport.checkbox.checked, true);
  assert.equal(usersGroup.checkbox.checked, false);
  assert.equal(usersGroup.checkbox.indeterminate, false);
  assert.equal(ordersGroup.checkbox.checked, false);
  assert.equal(ordersGroup.checkbox.indeterminate, true);
  assert.equal(rootPerm.checkbox.checked, false);
  assert.equal(rootPerm.checkbox.indeterminate, true);
  assert.deepEqual([...changes[1].leafValues], ['orders.export']);

  // Space on treeitem toggles checkbox and triggers cascade
  usersGroup.li.focus();
  usersGroup.li.dispatchEvent(makeKeyEvent(' '));
  assert.equal(usersGroup.checkbox.checked, true);
  assert.equal(userRead.checkbox.checked, true);
  assert.equal(changes.length, 3);
  assert.deepEqual([...changes[2].leafValues], ['orders.export', 'users.read']);

  // Space directly on native checkbox must not preventDefault or double-toggle
  const nativeSpace = makeKeyEvent(' ');
  usersGroup.checkbox.dispatchEvent(nativeSpace);
  assert.equal(nativeSpace.defaultPrevented, false);
  assert.equal(usersGroup.checkbox.checked, true);

  // form.reset() restores initial checked states and re-syncs tri-state cleanly
  for (const item of [rootPerm, ordersGroup, permRead, permWrite, permExport, usersGroup, userRead]) {
    item.checkbox.checked = item.checkbox.defaultChecked;
  }
  form.dispatchEvent(new Event('reset', { bubbles: true, cancelable: true }));
  await new Promise((resolve) => queueMicrotask(resolve));

  assert.equal(usersGroup.checkbox.checked, true);
  assert.equal(usersGroup.checkbox.indeterminate, false);
  assert.equal(ordersGroup.checkbox.checked, false);
  assert.equal(ordersGroup.checkbox.indeterminate, true);
  assert.equal(rootPerm.checkbox.checked, false);
  assert.equal(rootPerm.checkbox.indeterminate, true);
  assert.equal(changes.length, 4);
  assert.equal(changes[3].target, form);
  assert.deepEqual([...changes[3].leafValues], ['orders.read', 'orders.export', 'users.read']);
});

test('Tree: automatic tri-state cascade works without explicit data-kiln-tree-checkable and stops when cascade="false"', () => {
  const { doc, KilnUI } = createTreeRuntime();

  // Implicit cascade when checkboxes exist without data-kiln-tree-checkable
  const autoTree = doc.createElement('ul');
  autoTree.className = 'kiln-tree';
  autoTree.setAttribute('data-kiln-tree', '');
  const autoLeaf1 = buildItem(doc, { value: 'c1', label: 'C1', checkable: true, checked: true });
  const autoLeaf2 = buildItem(doc, { value: 'c2', label: 'C2', checkable: true, checked: false });
  const autoParent = buildItem(doc, { value: 'p', label: 'P', expanded: true, checkable: true, checked: false, children: [autoLeaf1, autoLeaf2] });
  autoTree.appendChild(autoParent.li);
  doc.body.appendChild(autoTree);

  KilnUI.init(autoTree);
  assert.equal(autoParent.checkbox.indeterminate, true);
  assert.equal(autoParent.checkbox.checked, false);
  autoParent.checkbox.click();
  assert.equal(autoLeaf2.checkbox.checked, true);

  // Explicit data-kiln-tree-cascade="false" disables cascade
  const tree = doc.createElement('ul');
  tree.className = 'kiln-tree';
  tree.setAttribute('data-kiln-tree', '');
  tree.setAttribute('data-kiln-tree-checkable', '');
  tree.setAttribute('data-kiln-tree-cascade', 'false');

  const leaf = buildItem(doc, { value: 'child', label: 'Child', checkable: true, checked: false });
  const parent = buildItem(doc, { value: 'parent', label: 'Parent', expanded: true, checkable: true, checked: false, children: [leaf] });
  tree.appendChild(parent.li);
  doc.body.appendChild(tree);

  const changes = [];
  tree.addEventListener('kiln:tree-change', (e) => changes.push(e.detail));

  KilnUI.init(tree);
  parent.checkbox.click();
  assert.equal(parent.checkbox.checked, true);
  assert.equal(leaf.checkbox.checked, false);
  assert.deepEqual([...changes[0].checkedValues], ['parent']);
  assert.deepEqual([...changes[0].leafValues], []);
});

test('Tree: selectable mode tracks .is-selected + aria-selected and emits kiln:tree-select without conflating toggle', () => {
  const { doc, KilnUI } = createTreeRuntime();
  const tree = doc.createElement('ul');
  tree.className = 'kiln-tree';
  tree.setAttribute('data-kiln-tree', '');
  tree.setAttribute('data-kiln-tree-selectable', '');

  const leaf1 = buildItem(doc, { value: 'cat-1-1', label: 'Mugs', nodeTag: 'button' });
  const branch1 = buildItem(doc, { value: 'cat-1', label: 'Ceramics', expanded: true, selected: true, children: [leaf1] });
  const leaf2 = buildItem(doc, { value: 'cat-2', label: 'Linens' });
  tree.appendChild(branch1.li);
  tree.appendChild(leaf2.li);
  doc.body.appendChild(tree);

  const selected = [];
  tree.addEventListener('kiln:tree-select', (e) => selected.push(e.detail));

  KilnUI.init(doc);
  assert.equal(branch1.li.classList.contains('is-selected'), true);
  assert.equal(branch1.li.getAttribute('aria-selected'), 'true');
  assert.equal(leaf1.li.getAttribute('aria-selected'), 'false');

  // Clicking chevron toggle collapses branch WITHOUT changing selection
  branch1.toggle.click();
  assert.equal(branch1.li.getAttribute('aria-expanded'), 'false');
  assert.equal(selected.length, 0);
  branch1.toggle.click();

  // Clicking .kiln-tree__node selects leaf1
  leaf1.labelEl.click();
  assert.equal(leaf1.li.classList.contains('is-selected'), true);
  assert.equal(leaf1.li.getAttribute('aria-selected'), 'true');
  assert.equal(branch1.li.classList.contains('is-selected'), false);
  assert.equal(branch1.li.getAttribute('aria-selected'), 'false');
  assert.equal(selected.length, 1);
  assert.equal(selected[0].item, leaf1.li);
  assert.equal(selected[0].value, 'cat-1-1');

  // ArrowDown + Enter selects leaf2
  leaf1.li.dispatchEvent(makeKeyEvent('ArrowDown'));
  assert.equal(doc.activeElement, leaf2.li);
  leaf2.li.dispatchEvent(makeKeyEvent('Enter'));
  assert.equal(leaf2.li.classList.contains('is-selected'), true);
  assert.equal(selected.length, 2);
  assert.equal(selected[1].value, 'cat-2');
});

test('Tree: idempotent init() and clean destroy(scope) teardown & re-init', () => {
  const { doc, KilnUI } = createTreeRuntime();
  const host = doc.createElement('div');
  const tree = doc.createElement('ul');
  tree.className = 'kiln-tree';
  tree.setAttribute('data-kiln-tree', '');

  const child = buildItem(doc, { value: 'sub', label: 'Sub' });
  const branch = buildItem(doc, { value: 'root', label: 'Root', expanded: false, children: [child] });
  tree.appendChild(branch.li);
  host.appendChild(tree);
  doc.body.appendChild(host);

  let toggleCount = 0;
  tree.addEventListener('kiln:tree-toggle', () => { toggleCount += 1; });

  KilnUI.init(host);
  KilnUI.init(host); // idempotent second init
  branch.toggle.click();
  assert.equal(toggleCount, 1, 'Double init must not duplicate listeners');

  // Destroy tears down listeners cleanly
  KilnUI.destroy(host);
  branch.toggle.click();
  assert.equal(toggleCount, 1, 'Destroyed tree must not respond to clicks');

  // Re-init on tree element itself (self-matching scope) & destroy(tree)
  KilnUI.init(tree);
  branch.toggle.click();
  assert.equal(toggleCount, 2, 'Re-initialized tree should resume handling events');

  KilnUI.destroy(tree);
  branch.toggle.click();
  assert.equal(toggleCount, 2, 'Self-scoped destroy(tree) must tear down listeners');
});

test('Print stylesheet & mobile tree CSS rules exist in source and dist bundles, and doc versions are aligned to 2.3', () => {
  const srcCss = fs.readFileSync(path.join(rootDir, 'src/css/11f-tree-print.css'), 'utf8');
  const distCss = fs.readFileSync(path.join(rootDir, 'dist/css/kiln-ui.css'), 'utf8');
  const minCss = fs.readFileSync(path.join(rootDir, 'dist/css/kiln-ui.min.css'), 'utf8');

  for (const sheet of [srcCss, distCss]) {
    assert.ok(sheet.includes('@media not print'), 'Missing @media not print guard for .kiln-print-only');
    assert.ok(sheet.includes('.kiln-print-only'), 'Missing .kiln-print-only utility');
    assert.ok(sheet.includes('@media print'), 'Missing @media print block');
    assert.ok(sheet.includes('.kiln-no-print'), 'Missing .kiln-no-print utility');
    for (const hiddenSel of [
      '.kiln-app__dock',
      '.kiln-app__sidebar',
      '.kiln-app__bar',
      '.kiln-app-drawer',
      '.kiln-save-bar',
      '.kiln-editor-bar',
      '.kiln-bulk-bar',
      '.kiln-filter-bar',
      '.kiln-pagination',
      '.kiln-page-actions',
      '.kiln-toast-region',
      '.kiln-portal',
      '.kiln-loading-overlay',
      '.kiln-loading-screen',
      '.kiln-table-scroll-hint',
    ]) {
      assert.ok(sheet.includes(hiddenSel), `Print stylesheet missing selector: ${hiddenSel}`);
    }
    assert.ok(sheet.includes('display: table-header-group;'), 'Missing table-header-group print rule');
    assert.ok(sheet.includes('break-inside: avoid;'), 'Missing break-inside: avoid print rule');
    assert.ok(sheet.includes('print-color-adjust: exact;'), 'Missing print-color-adjust: exact rule');
    assert.ok(sheet.includes('--kiln-tree-indent: 16px;'), 'Missing mobile tree indent cap');
    assert.ok(sheet.includes('@media (hover: none), (pointer: coarse)'), 'Missing touch target adaptation for tree');
  }

  assert.ok(minCss.includes('@media print'), 'Minified CSS missing @media print');
  assert.ok(minCss.includes('.kiln-tree'), 'Minified CSS missing .kiln-tree');
  assert.ok(minCss.includes('.kiln-no-print'), 'Minified CSS missing .kiln-no-print');
  assert.ok(minCss.includes('.kiln-print-only'), 'Minified CSS missing .kiln-print-only');

  // Verify doc version headers stay aligned with package.json (no stale 2.2 drift)
  const pkgVersion = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8')).version;
  const pkgMinor = pkgVersion.split('.').slice(0, 2).join('.');
  const integrationDoc = fs.readFileSync(path.join(rootDir, 'docs/INTEGRATION.md'), 'utf8');
  assert.ok(integrationDoc.includes(`# Kiln UI ${pkgVersion} Dual-Host Integration Guide`), `Expected INTEGRATION.md header to match ${pkgVersion}`);
  assert.doesNotMatch(integrationDoc, /Kiln UI 2\.2/);

  const homeEn = JSON.parse(fs.readFileSync(path.join(rootDir, 'docs/i18n/home.en.json'), 'utf8'));
  const homeZh = JSON.parse(fs.readFileSync(path.join(rootDir, 'docs/i18n/home.zh.json'), 'utf8'));
  assert.ok(homeEn['hero.eyebrow'].includes(pkgMinor), `home.en.json eyebrow expected ${pkgMinor}, got: ${homeEn['hero.eyebrow']}`);
  assert.ok(homeZh['hero.eyebrow'].includes(pkgMinor), `home.zh.json eyebrow expected ${pkgMinor}, got: ${homeZh['hero.eyebrow']}`);
  assert.equal(homeEn['hero.eyebrow'].includes('2.2'), false);
  assert.equal(homeZh['hero.eyebrow'].includes('2.2'), false);
});
