import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../src/js/02-modal.js', import.meta.url), 'utf8');

class OverlayElement extends EventTarget {
  attributes = new Map();
  forms = [];

  constructor(id) {
    super();
    this.id = id;
  }

  hasAttribute(name) { return this.attributes.has(name); }
  setAttribute(name, value) { this.attributes.set(name, value); }
  removeAttribute(name) { this.attributes.delete(name); }
  matches(selector) { return selector === '[aria-busy="true"]' && this.attributes.get('aria-busy') === 'true'; }
  focus() {}
  closest() { return null; }
  querySelector() { return null; }
  querySelectorAll(selector) { return selector === 'form' ? this.forms : []; }
}

function fixture() {
  const modal = new OverlayElement('editor');
  const confirm = new OverlayElement('kiln-confirm-dialog');
  const portalChildren = new Set();
  const classes = new Set();
  const classList = {
    add: (name) => classes.add(name),
    remove: (name) => classes.delete(name),
    contains: (name) => classes.has(name),
  };
  const portal = { contains: (node) => portalChildren.has(node), appendChild: (node) => portalChildren.add(node) };
  const document = {
    getElementById: (id) => [modal, confirm].find((node) => node.id === id) || null,
    querySelectorAll: () => [],
    body: { classList },
    documentElement: { classList, clientWidth: 1440 },
  };
  const engine = vm.runInNewContext(source + '\noverlayEngine;', {
    document,
    window: { innerWidth: 1440, requestAnimationFrame: () => {} },
    Element: OverlayElement,
    HTMLElement: OverlayElement,
    CustomEvent,
    closeAllFloating: () => {},
    acquireInert: () => {},
    releaseInert: () => {},
    registerModule: () => {},
    registerCleanup: () => {},
    hostAdapter: {},
    overlayOwners: new WeakMap(),
    sourceRoot: () => null,
    feedbackRoot: () => null,
    getFloatingTrigger: (element) => element,
    getPortal: () => portal,
    syncPortalTheme: () => {},
    t: (key) => key,
  });
  return { engine, modal, confirm };
}

test('a dirty editor lets its discard confirmation be canceled and reopened', async () => {
  const { engine, modal, confirm } = fixture();
  const form = new EventTarget();
  form.dataset = { dirty: 'true' };
  modal.forms.push(form);

  engine.modal.open(modal);
  engine.modal.requestClose();
  assert.equal(engine.modal.getActive(), confirm);

  engine.modal.requestClose();
  await Promise.resolve();
  assert.equal(engine.modal.getActive(), modal);
  assert.equal(form.dataset.dirty, 'true');

  engine.modal.requestClose();
  assert.equal(engine.modal.getActive(), confirm);
  engine.modal.close();
  await Promise.resolve();
  engine.modal.close();
});

test('busy and canceled close requests leave the modal open', () => {
  const { engine, modal } = fixture();
  engine.modal.open(modal);

  modal.setAttribute('aria-busy', 'true');
  engine.modal.requestClose();
  assert.equal(engine.modal.getActive(), modal);

  modal.removeAttribute('aria-busy');
  modal.addEventListener('kiln:modal-before-close', (event) => {
    assert.equal(event.detail.reason, 'api');
    event.preventDefault();
  }, { once: true });
  engine.modal.requestClose();
  assert.equal(engine.modal.getActive(), modal);

  engine.modal.requestClose();
  assert.equal(engine.modal.getActive(), null);
});

test('a concurrent confirm request settles without replacing the active confirmation', async () => {
  const { engine, confirm } = fixture();
  const first = engine.confirm();
  assert.equal(await engine.confirm(), false);
  assert.equal(engine.modal.getActive(), confirm);
  engine.modal.requestClose();
  assert.equal(await first, false);
  assert.equal(engine.modal.getActive(), null);
});

test('lockScroll compensates body padding only when locking root actually widens the layout', () => {
  const modal = new OverlayElement('editor');
  const portalChildren = new Set();
  const rootClasses = new Set();
  const bodyClasses = new Set();
  const makeClassList = (set) => ({
    add: (name) => set.add(name),
    remove: (name) => set.delete(name),
    contains: (name) => set.has(name),
  });
  let stableGutter = true;
  const props = new Map();
  const body = { classList: makeClassList(bodyClasses), style: { paddingRight: '' } };
  const documentElement = {
    classList: makeClassList(rootClasses),
    style: {
      setProperty: (k, v) => props.set(k, v),
      removeProperty: (k) => props.delete(k),
    },
    getBoundingClientRect: () => ({
      width: (!stableGutter && rootClasses.has('kiln-modal-open')) ? 1920 : 1905,
    }),
  };
  const portal = { contains: (node) => portalChildren.has(node), appendChild: (node) => portalChildren.add(node) };
  const engine = vm.runInNewContext(source + '\noverlayEngine;', {
    document: {
      getElementById: (id) => (id === 'editor' ? modal : null),
      querySelectorAll: () => [],
      body,
      documentElement,
    },
    window: {
      innerWidth: 1920,
      requestAnimationFrame: () => {},
      getComputedStyle: () => ({ paddingRight: '0px' }),
    },
    Element: OverlayElement,
    HTMLElement: OverlayElement,
    CustomEvent,
    closeAllFloating: () => {},
    acquireInert: () => {},
    releaseInert: () => {},
    registerModule: () => {},
    registerCleanup: () => {},
    hostAdapter: {},
    overlayOwners: new WeakMap(),
    sourceRoot: () => null,
    feedbackRoot: () => null,
    getFloatingTrigger: (element) => element,
    getPortal: () => portal,
    syncPortalTheme: () => {},
    t: (key) => key,
  });

  // Case 1: scrollbar-gutter: stable -> width unchanged -> 0px compensation
  engine.modal.open(modal);
  assert.equal(body.style.paddingRight, '');
  assert.equal(props.has('--kiln-scrollbar-compensation'), false);
  engine.modal.close();

  // Case 2: classic scrollbar without gutter -> width widens by 15px -> 15px compensation
  stableGutter = false;
  engine.modal.open(modal);
  assert.equal(body.style.paddingRight, '15px');
  assert.equal(props.get('--kiln-scrollbar-compensation'), '15px');
  engine.modal.close();
  assert.equal(body.style.paddingRight, '');
  assert.equal(props.has('--kiln-scrollbar-compensation'), false);
});
