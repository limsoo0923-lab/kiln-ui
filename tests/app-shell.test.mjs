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
  f.collapse.dispatchEvent(new Event('click'));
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
    f.init();
  }
  assert.ok(f.group.open);
  f.collapse.dispatchEvent(new Event('click'));
  assert.equal(f.storage.get('shop.nav'), 'full');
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
