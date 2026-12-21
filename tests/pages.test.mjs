import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

test('one workbench survives viewport changes, docking, repeated init and teardown', () => {
  const doc = {};
  const node = () => Object.assign(new EventTarget(), {
    focus() { doc.activeElement = this; },
    contains(child) { return child === this; },
  });
  const root = node(), edit = node(), preview = node(), button = node(), media = node();
  const label = {};
  Object.assign(button, {
    dataset: { kilnPreviewLabel: '预览', kilnHideLabel: '收起预览', kilnEditLabel: '返回编辑' },
    querySelector: () => label,
    setAttribute(key, value) { this[key] = value; },
  });
  const nodes = { '[data-kiln-edit]': edit, '[data-kiln-preview]': preview, '[data-kiln-preview-toggle]': button };
  Object.assign(root, { matches: () => true, clientWidth: 900, querySelector: key => nodes[key], querySelectorAll: () => [] });
  let init, destroy, resize;
  vm.runInNewContext(fs.readFileSync(new URL('../src/js/11-workbench.js', import.meta.url), 'utf8'), {
    window: { matchMedia(query) { assert.equal(query, '(max-width: 1120px)'); return media; } },
    AbortController, document: doc,
    queryAllWithSelf(scope, selector) {
      const results = [];
      if (scope?.matches?.(selector)) results.push(scope);
      scope?.querySelectorAll?.(selector).forEach((el) => results.push(el));
      return results;
    },
    registerModule(fn) { init = fn; },
    registerCleanup(fn) { destroy = fn; },
    watchSize(_, fn) { resize = fn; },
  });
  const state = () => [edit.hidden, preview.hidden, label.textContent, button['aria-expanded']];
  const click = () => button.dispatchEvent(new Event('click'));
  init(root);
  init(root);
  assert.deepEqual(state(), [false, false, '收起预览', 'true']);
  click();
  assert.deepEqual(state(), [false, true, '预览', 'false']);
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  click();
  assert.deepEqual(state(), [true, false, '返回编辑', 'true']);
  assert.equal(doc.activeElement, preview);
  root.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }));
  assert.equal(doc.activeElement, button);
  assert.deepEqual(state(), [false, true, '预览', 'false']);
  media.matches = false;
  root.clientWidth = 600;
  resize();
  assert.ok(preview.hidden);
  root.clientWidth = 950;
  resize();
  assert.equal(preview.hidden, false);
  destroy(root);
  click();
  assert.equal(preview.hidden, false);
  init(root);
  click();
  assert.equal(preview.hidden, true);
});

const php = spawnSync('php', ['-v']);
test('extended policy validates the first bad field and survives a short form save', {
  skip: php.error?.code === 'ENOENT' && 'PHP CLI unavailable',
}, () => {
  const result = spawnSync('php', ['-r', String.raw`
    namespace KilnUIExample;
    require 'docs/examples/log-settings.php';
    $post = ['days'=>'90', 'extended'=>'1', 'level'=>'info', 'limit'=>'7000', 'threshold'=>'5500'];
    $saved = parse_logs($post);
    $short = parse_logs(['logging'=>'1','days'=>'7'], $saved);
    $errors = [];
    foreach ([['limit'=>'0','threshold'=>''], ['threshold'=>'7001'], ['level'=>[]], ['mask'=>'0'], ['days'=>'2']] as $bad) {
      $errors[] = [policy_error($bad + $post)[0], parse_logs($bad + $post)];
    }
    echo json_encode([$short, valid_logs($short), valid_logs(['threshold'=>8000] + $short), $errors]);
  `], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), [
    { logging: true, days: 7, level: 'info', limit: 7000, threshold: 5500, mask: false },
    true, false, ['limit', 'threshold', 'level', 'mask', 'days'].map(name => [name, null]),
  ]);
});
