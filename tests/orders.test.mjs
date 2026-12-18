import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

// Keep production and pilot datasets on the same PHP request path.
const php = spawnSync('php', ['-v']);
function scenario(name, requests, pilot = true) {
  const run = spawnSync('php', ['-r', String.raw`
    namespace KilnUIExample;
    require 'order-service.php';
    require '../../tests/fixtures/order-pilot.php';
    [$name, $requests, $pilot] = json_decode(stream_get_contents(STDIN), true);
    $data = order_seed($pilot, $name);
    $generation = $data['generation'];
    foreach ($requests as $req) {
      if (!empty($req['retry'])) $req['retry'] = $data['task']['key'];
      $results[] = order_action($data, $req + ['generation' => $generation]);
      $data = json_decode(json_encode($data), true);
    }
    echo json_encode($results);
  `], {
    input: JSON.stringify([name, requests, pilot]), cwd: new URL('../docs/examples/', import.meta.url), encoding: 'utf8',
  });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stderr, '');
  return JSON.parse(run.stdout);
}
const check = (name, fn) => test(name, { skip: php.error?.code === 'ENOENT' && 'PHP CLI unavailable' }, fn);
const list = (query = {}) => ({ op: 'list', query });
const ids = page => page.rows.map(row => row.id);
const write = { op: 'save', id: 'K02', note: '周五下午送达', version: 1 };
const read = { op: 'detail', id: 'K02' };
const batch = { op: 'archive', ids: ['K01', 'K03'] };

check('search and status counts use the authorized dataset before paging', () => {
  const [a, b, c, black, none, paid, week, glass, reversed, bad] = scenario('normal', [
    list(), list({ p: 2 }), list({ p: 3 }), list({ q: '黑色' }), list({ q: '黑色', status: '待处理' }),
    list({ status: '已付款', p: 2 }), list({ from: '2026-12-06', to: '2026-12-12' }),
    list({ q: '透明', from: '2026-12-06' }), list({ sort: 'desc' }), list({ from: '2026-12-12', to: '2026-12-01' }),
  ]);
  assert.deepEqual([a, b, c].flatMap(ids), Array.from({ length: 12 }, (_, i) => 'K' + String(i + 1).padStart(2, '0')));
  assert.deepEqual(ids(black), ['K01', 'K05', 'K09']);
  assert.equal(none.total, 0);
  assert.equal(none.counts.已付款, 3);
  assert.deepEqual(ids(paid), ['K09', 'K11']);
  assert.deepEqual(week.counts, { '': 7, 已付款: 3, 待处理: 3, 已归档: 1 });
  assert.deepEqual(ids(glass), ['K08', 'K12']);
  assert.deepEqual(ids(reversed), ids(c).reverse());
  assert.ok(bad.error);
  const [demo, page, search, excluded] = scenario('normal', [
    list(), list({ p: 2 }), list({ q: 'D106', status: '待处理' }), list({ q: 'D106', status: '已付款' }),
  ], false);
  assert.equal(demo.total, 8);
  assert.deepEqual(ids(page), ['D106', 'D107', 'D108']);
  assert.deepEqual(ids(search), ['D106']);
  assert.equal(excluded.total, 0);
});

check('archive rejects off-page records, reports per-ID failures and retries just the failure', () => {
  const [off, first, middle, invalid, retry, archived, locked] = scenario('normal', [
    { ...batch, ids: ['K05'] }, batch, list(), { ...batch, retry: true },
    { ...batch, ids: ['K03'], retry: true }, list({ status: '已归档' }), { ...write, id: 'K01' },
  ]);
  assert.ok(off.error);
  assert.deepEqual(first.task.done, ['K01']);
  assert.deepEqual(Object.keys(first.task.failed), ['K03']);
  assert.deepEqual(middle.counts, { '': 12, 已付款: 5, 待处理: 5, 已归档: 2 });
  assert.ok(invalid.error);
  assert.deepEqual(retry.task.done, ['K01', 'K03']);
  assert.deepEqual(ids(archived), ['K01', 'K03', 'K12']);
  assert.equal(archived.counts.已付款, 4);
  assert.equal(locked.readonly, true);
});

check('page clamps after last rows archive, lost receipts survive a new read', () => {
  const query = { p: 2, status: '已付款' };
  const [ack, page] = scenario('archiveLost', [{ ...batch, query, ids: ['K09', 'K11'] }, list(query)]);
  assert.ok(ack.unknown);
  assert.equal(page.page, 1);
  assert.equal(page.total, 4);
  assert.deepEqual(page.task.done, ['K09', 'K11']);
});

check('note timeouts, readback errors, stale writes and reset generations are distinct', () => {
  const [ack, before, saved, after, duplicate, reset, stale] = scenario('normal', [
    write, read, write, read, write, { op: 'reset', scenario: 'normal' }, write,
  ]);
  assert.ok(ack.unknown);
  assert.equal(before.version, 1);
  assert.equal(saved.version, 2);
  assert.equal(after.note, write.note);
  assert.ok(duplicate.conflict && reset.reset && stale.error);
  const [lost, failed, verified] = scenario('unknown', [write, read, read]);
  assert.ok(lost.unknown && failed.error);
  assert.equal(verified.note, write.note);
  assert.equal(verified.version, 2);
  assert.ok(scenario('conflict', [write])[0].conflict);
});

check('denied, read-only, revoked, empty, initial failure and refresh failure stay distinct', () => {
  for (const res of scenario('denied', [list(), read, write, batch])) {
    assert.ok(res.denied && !res.rows && !res.note);
  }
  for (const mode of ['readonly', 'revoke']) {
    const [a, b, c] = scenario(mode, [write, batch, list()]);
    assert.ok(a.readonly && b.readonly && c.readonly);
    assert.equal(c.counts.已归档, 1);
  }
  assert.ok(scenario('empty', [list()])[0].empty);
  assert.ok(scenario('first', [list(), list()])[0].error);
  const [initial, failed, restored] = scenario('refresh', [list(), list(), list()]);
  assert.ok(failed.error);
  assert.deepEqual(ids(restored), ids(initial));
});
