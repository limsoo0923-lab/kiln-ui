import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditPlugin } from '../scripts/audit-plugin.mjs';
import { verifyRuntime } from '../scripts/verify-runtime.mjs';
import { handleRpcMessage } from '../scripts/mcp-server.mjs';

const repo = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(repo, 'dist');

function makeFixture(t, files = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-ai-eval-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.cpSync(dist, path.join(root, 'assets/kiln-ui'), { recursive: true });
  for (const [rel, content] of Object.entries(files)) {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content, 'utf8');
  }
  return root;
}

function writeFile(root, rel, content) {
  const abs = path.join(root, rel);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

function findingRules(report) {
  return [...(report.errors || []), ...(report.warnings || []), ...(report.gaps || [])].map(f => f.rule);
}

test('Scenario 1: React / TSX orders list allows dynamic width style and blocks layout style', t => {
  const root = makeFixture(t, {
    'src/OrdersPage.tsx': `import React from 'react';

export function OrdersPage({ pct = 64 }: { pct?: number }) {
  return (
    <div className="kiln-admin">
      <div className="kiln-shell">
        <div className="kiln-page-header">
          <div className="kiln-page-header__copy">
            <h1 className="kiln-title">Orders</h1>
            <p className="kiln-subtitle">Recent customer orders and fulfillment progress.</p>
          </div>
          <div className="kiln-page-actions">
            <button type="button" className="kiln-btn kiln-btn--primary">
              <svg className="kiln-icon" aria-hidden="true">
                <use href="/assets/kiln-ui/icons/kiln-ui.svg#plus" />
              </svg>
              New order
            </button>
          </div>
        </div>
        <div className="kiln-card">
          <div className="kiln-table-wrap">
            <table className="kiln-table" data-kiln-table="adaptive" aria-label="Orders">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Fulfillment</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><span className="kiln-mono">#1042</span></td>
                  <td>
                    <div className="kiln-progress" role="progressbar" aria-label="Fulfillment" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                      <div className="kiln-progress__track">
                        <div className="kiln-progress__bar" style={{ width: \`\${pct}%\` }} />
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
`,
  });

  const cleanAudit = auditPlugin(root, { host: 'web', strict: true, lang: 'en' });
  assert.equal(cleanAudit.status, 'static-pass', JSON.stringify(cleanAudit, null, 2));
  assert.equal(cleanAudit.passed, true);
  assert.equal(cleanAudit.strict, true);

  const cleanVerify = verifyRuntime([path.join(root, 'src/OrdersPage.tsx')], { host: 'web', strict: true });
  assert.equal(cleanVerify.status, 'pass', JSON.stringify(cleanVerify, null, 2));
  assert.equal(cleanVerify.passed, true);

  // Contrast case: hardcoded JSX layout style must be flagged
  writeFile(root, 'src/BadOrdersPage.tsx', `import React from 'react';
export function BadOrdersPage() {
  return (
    <div className="kiln-admin">
      <div className="kiln-card" style={{ marginTop: 12 }}>Hello</div>
    </div>
  );
}
`);
  const badAudit = auditPlugin(root, { host: 'web', strict: true, lang: 'en' });
  assert.equal(badAudit.status, 'review');
  assert.equal(badAudit.passed, false);
  const inlineHit = badAudit.warnings.find(f => f.rule === 'inline-layout-style');
  assert.ok(inlineHit, 'Expected inline-layout-style warning for style={{ marginTop: 12 }}');
  assert.ok(inlineHit.hint, 'Expected hint on inline-layout-style finding');
  assert.ok(inlineHit.spec, 'Expected spec anchor on inline-layout-style finding');
});

test('Scenario 2: Vue 3 SFC product management page passes strict audit and verify', t => {
  const root = makeFixture(t, {
    'src/ProductsPage.vue': `<script setup>
const products = [
  { id: 'SKU-101', name: 'Ceramic Mug', stock: 24 },
];
</script>

<template>
  <div class="kiln-admin">
    <div class="kiln-shell">
      <div class="kiln-page-header">
        <div class="kiln-page-header__copy">
          <h1 class="kiln-title">Products</h1>
          <p class="kiln-subtitle">Manage catalog pricing and inventory.</p>
        </div>
        <div class="kiln-page-actions">
          <button type="button" class="kiln-btn kiln-btn--primary">
            <svg class="kiln-icon" aria-hidden="true">
              <use href="/assets/kiln-ui/icons/kiln-ui.svg#plus"></use>
            </svg>
            Add product
          </button>
        </div>
      </div>
      <div class="kiln-card">
        <div class="kiln-table-wrap">
          <table class="kiln-table" data-kiln-table="adaptive" aria-label="Products">
            <thead>
              <tr>
                <th scope="col">SKU</th>
                <th scope="col">Name</th>
                <th scope="col" data-kiln-align="end">Stock</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in products" :key="item.id">
                <td><span class="kiln-mono">{{ item.id }}</span></td>
                <td>{{ item.name }}</td>
                <td data-kiln-align="end"><span class="kiln-num">{{ item.stock }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.product-store.kiln-admin {
  --kiln-primary: #2563eb;
}
</style>
`,
  });

  const audit = auditPlugin(root, { host: 'web', strict: true, lang: 'en' });
  assert.equal(audit.status, 'static-pass', JSON.stringify(audit, null, 2));
  assert.equal(audit.passed, true);
  assert.equal(audit.gaps.length, 0);

  const verify = verifyRuntime([path.join(root, 'src/ProductsPage.vue')], { host: 'web', strict: true });
  assert.equal(verify.status, 'pass', JSON.stringify(verify, null, 2));
  assert.equal(verify.passed, true);
});

test('Scenario 3: Svelte settings page with save bar passes strict audit and verify', t => {
  const root = makeFixture(t, {
    'src/SettingsPage.svelte': `<script>
  let storeName = 'Northwind Shop';
</script>

<div class="kiln-admin">
  <div class="kiln-shell kiln-shell--narrow">
    <form id="settings-form" data-kiln-unsaved-guard class="kiln-stack">
      <div class="kiln-page-header">
        <div class="kiln-page-header__copy">
          <h1 class="kiln-title">Store Settings</h1>
          <p class="kiln-subtitle">Configure general store preferences.</p>
        </div>
      </div>
      <div class="kiln-card">
        <div class="kiln-card__body kiln-stack">
          <div class="kiln-field">
            <label class="kiln-label" for="store-name">Store name</label>
            <input id="store-name" name="store_name" class="kiln-input" type="text" bind:value={storeName} />
          </div>
        </div>
      </div>
      <div class="kiln-save-bar" data-kiln-save-bar>
        <div class="kiln-save-bar__info">
          <span class="kiln-save-bar__dot" aria-hidden="true"></span>
          <span>Unsaved changes</span>
        </div>
        <div class="kiln-save-bar__actions">
          <button type="reset" class="kiln-btn kiln-btn--secondary">Discard</button>
          <button type="submit" class="kiln-btn kiln-btn--primary">Save changes</button>
        </div>
      </div>
    </form>
  </div>
</div>

<style>
.settings-app.kiln-admin {
  --kiln-primary: #0f766e;
}
</style>
`,
  });

  const audit = auditPlugin(root, { host: 'web', strict: true, lang: 'en' });
  assert.equal(audit.status, 'static-pass', JSON.stringify(audit, null, 2));
  assert.equal(audit.passed, true);
  assert.equal(audit.gaps.length, 0);

  const verify = verifyRuntime([path.join(root, 'src/SettingsPage.svelte')], { host: 'web', strict: true });
  assert.equal(verify.status, 'pass', JSON.stringify(verify, null, 2));
  assert.equal(verify.passed, true);
});

test('Scenario 4: Native Web Admin overview dashboard has valid shell and zero nesting violations', t => {
  const root = makeFixture(t, {
    'index.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Overview</title>
  <link rel="stylesheet" href="./assets/kiln-ui/css/kiln-ui.min.css">
  <script defer src="./assets/kiln-ui/js/kiln-ui.min.js"></script>
</head>
<body class="kiln-standalone">
  <div class="kiln-admin">
    <div class="kiln-app" data-kiln-app>
      <main class="kiln-app__workspace">
        <div class="kiln-shell kiln-shell--dashboard kiln-stack">
          <div class="kiln-page-header">
            <div class="kiln-page-header__copy">
              <h1 class="kiln-title">Overview</h1>
              <p class="kiln-subtitle">Daily revenue and operational queues.</p>
            </div>
            <div class="kiln-page-actions">
              <button type="button" class="kiln-btn kiln-btn--primary">Export report</button>
            </div>
          </div>
          <div class="kiln-stat-grid">
            <div class="kiln-stat">
              <div class="kiln-stat__head"><span class="kiln-stat__label">Revenue</span></div>
              <div class="kiln-stat__value kiln-num">$12,480</div>
            </div>
            <div class="kiln-stat">
              <div class="kiln-stat__head"><span class="kiln-stat__label">Orders</span></div>
              <div class="kiln-stat__value kiln-num">84</div>
            </div>
          </div>
          <div class="kiln-card">
            <div class="kiln-card__head">
              <h2 class="kiln-card__title">Pending tasks</h2>
            </div>
            <div class="kiln-card-list">
              <div class="kiln-card-list__row">
                <div class="kiln-card-list__body">Verify payout bank details</div>
                <span class="kiln-badge kiln-badge--warning">Action needed</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  </div>
</body>
</html>
`,
  });

  const audit = auditPlugin(root, { host: 'web', strict: true, lang: 'en' });
  assert.equal(audit.status, 'static-pass', JSON.stringify(audit, null, 2));
  assert.equal(audit.passed, true);

  const verify = verifyRuntime([path.join(root, 'index.html')], { host: 'web', strict: true });
  assert.equal(verify.status, 'pass', JSON.stringify(verify, null, 2));
  assert.equal(verify.score, 100);
});

test('Scenario 5: WordPress plugin settings page respects asset load order and host boundaries', t => {
  const root = makeFixture(t, {
    'admin/settings.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Plugin Settings</title>
  <link rel="stylesheet" href="../assets/kiln-ui/css/kiln-ui.min.css">
  <link rel="stylesheet" href="../assets/kiln-ui/css/kiln-ui-wp.min.css">
  <script defer src="../assets/kiln-ui/js/kiln-ui-wp.min.js"></script>
  <script defer src="../assets/kiln-ui/js/kiln-ui.min.js"></script>
</head>
<body>
  <div class="wrap kiln-admin my-shop-plugin">
    <div class="kiln-shell kiln-shell--narrow kiln-stack">
      <div class="kiln-page-header">
        <div class="kiln-page-header__copy">
          <h1 class="kiln-title">Sync Settings</h1>
          <p class="kiln-subtitle">WordPress plugin configuration.</p>
        </div>
      </div>
      <form id="wp-sync-form" data-kiln-unsaved-guard class="kiln-stack">
        <div class="kiln-card">
          <div class="kiln-card__body kiln-stack">
            <div class="kiln-field">
              <label class="kiln-label" for="api-endpoint">Endpoint URL</label>
              <input id="api-endpoint" name="api_endpoint" class="kiln-input" type="url" value="https://api.example.com/v1">
            </div>
          </div>
        </div>
        <div class="kiln-cluster kiln-cluster--end">
          <button type="submit" class="kiln-btn kiln-btn--primary">Save settings</button>
        </div>
      </form>
    </div>
  </div>
</body>
</html>
`,
    'admin/plugin.css': `.my-shop-plugin.kiln-admin {
  --kiln-primary: #2271b1;
}
`,
  });

  const audit = auditPlugin(root, { host: 'wp', strict: true, lang: 'en' });
  assert.equal(audit.status, 'static-pass', JSON.stringify(audit, null, 2));
  assert.equal(audit.passed, true);

  const verify = verifyRuntime([path.join(root, 'admin/settings.html')], { host: 'wp', strict: true });
  assert.equal(verify.status, 'pass', JSON.stringify(verify, null, 2));
  assert.equal(verify.score, 100);
});

test('Scenario 6: AI mistake book self-healing loop detects defects with guidance and verifies clean fix', async t => {
  const brokenRoot = makeFixture(t, {
    'orders.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Broken Orders</title>
  <link rel="stylesheet" href="./assets/kiln-ui/css/kiln-ui.min.css">
  <script defer src="./assets/kiln-ui/js/kiln-ui.min.js"></script>
</head>
<body class="kiln-standalone">
  <div class="kiln-admin">
    <div class="kiln-shell kiln-stack">
      <div class="kiln-page-header">
        <div class="kiln-page-header__copy">
          <h1 class="kiln-title">Orders</h1>
        </div>
        <div class="kiln-page-actions">
          <button type="button" class="kiln-bttn kiln-btn--primary" data-kiln-drawer-open="missing-drawer">Open detail</button>
          <button type="button" class="kiln-btn kiln-btn--primary">
            <svg class="kiln-icon" aria-hidden="true">
              <use href="./assets/kiln-ui/icons/kiln-ui.svg#nonexistent-ai-icon"></use>
            </svg>
            Create
          </button>
        </div>
      </div>
      <div class="kiln-card">
        <div class="kiln-notice kiln-notice--warning">
          <div class="kiln-notice__content">
            <div class="kiln-notice__title">Nested notice</div>
          </div>
        </div>
        <div class="kiln-card__body">
          <div class="kiln-table-wrap">
            <table class="kiln-table" aria-label="Orders">
              <thead><tr><th scope="col">ID</th></tr></thead>
              <tbody><tr><td>#1001</td></tr></tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  </div>
  <script>
    function removeOrder() {
      return confirm('Delete this order?');
    }
  </script>
</body>
</html>
`,
  });

  const brokenAudit = auditPlugin(brokenRoot, { host: 'web', strict: true, lang: 'en' });
  const brokenRules = new Set(findingRules(brokenAudit));
  for (const expected of [
    'unknown-kiln-class',
    'unknown-kiln-icon',
    'nested-card-padding',
    'nested-self-bordered',
    'multiple-primary-buttons',
    'native-dialog',
  ]) {
    assert.ok(brokenRules.has(expected), `Expected rule ${expected} in ${[...brokenRules].join(', ')}`);
  }
  const typoFinding = brokenAudit.errors.find(f => f.rule === 'unknown-kiln-class');
  assert.ok(Array.isArray(typoFinding.suggestions) && typoFinding.suggestions.includes('kiln-btn'), `Expected kiln-btn suggestion, got: ${JSON.stringify(typoFinding)}`);
  for (const f of [...brokenAudit.errors, ...brokenAudit.warnings]) {
    assert.ok(f.hint, `Missing hint on ${f.rule}`);
    assert.ok(f.spec, `Missing spec on ${f.rule}`);
  }
  assert.equal(brokenAudit.passed, false);

  const brokenVerify = verifyRuntime([path.join(brokenRoot, 'orders.html')], { host: 'web', strict: true });
  assert.equal(brokenVerify.status, 'fail');
  assert.equal(brokenVerify.passed, false);
  assert.ok(brokenVerify.score < 100);
  const deadTarget = brokenVerify.findings.find(f => /drawer|target/i.test(f.rule) && /missing-drawer/.test(f.message));
  assert.ok(deadTarget, `Expected dead drawer trigger finding, got: ${JSON.stringify(brokenVerify.findings)}`);
  assert.ok(deadTarget.fix, 'Expected fix guidance on verify finding');

  // Verify MCP kiln_audit forwards strict=true accurately
  const mcpResp = await handleRpcMessage({
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: {
      name: 'kiln_audit',
      arguments: {
        targets: [brokenRoot],
        host: 'web',
        strict: true,
        lang: 'en',
      },
    },
  });
  const mcpPayload = JSON.parse(mcpResp.result.content[0].text);
  assert.equal(mcpPayload.strict, true);
  assert.equal(mcpPayload.passed, false);

  // Healed version passes both strict audit and strict runtime verification
  const healedRoot = makeFixture(t, {
    'orders.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Orders</title>
  <link rel="stylesheet" href="./assets/kiln-ui/css/kiln-ui.min.css">
  <script defer src="./assets/kiln-ui/js/kiln-ui.min.js"></script>
</head>
<body class="kiln-standalone">
  <div class="kiln-admin">
    <div class="kiln-shell kiln-stack">
      <div class="kiln-page-header">
        <div class="kiln-page-header__copy">
          <h1 class="kiln-title">Orders</h1>
        </div>
        <div class="kiln-page-actions">
          <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-drawer-open="order-drawer">Open detail</button>
          <button type="button" class="kiln-btn kiln-btn--primary">
            <svg class="kiln-icon" aria-hidden="true">
              <use href="./assets/kiln-ui/icons/kiln-ui.svg#plus"></use>
            </svg>
            Create
          </button>
        </div>
      </div>
      <div class="kiln-notice kiln-notice--warning">
        <div class="kiln-notice__content">
          <div class="kiln-notice__title">Pending review</div>
        </div>
      </div>
      <div class="kiln-card">
        <div class="kiln-table-wrap">
          <table class="kiln-table" data-kiln-table="adaptive" aria-label="Orders">
            <thead><tr><th scope="col">ID</th></tr></thead>
            <tbody><tr><td>#1001</td></tr></tbody>
          </table>
        </div>
      </div>
      <div id="order-drawer" class="kiln-drawer" data-kiln-drawer role="dialog" aria-labelledby="order-drawer-title" hidden>
        <div class="kiln-drawer__panel">
          <div class="kiln-drawer__head">
            <h2 id="order-drawer-title" class="kiln-drawer__title">Order detail</h2>
            <button type="button" class="kiln-drawer__close" data-kiln-drawer-close aria-label="Close">
              <svg class="kiln-icon" aria-hidden="true">
                <use href="./assets/kiln-ui/icons/kiln-ui.svg#x"></use>
              </svg>
            </button>
          </div>
          <div class="kiln-drawer__body">
            <p>Order #1001</p>
          </div>
          <div class="kiln-drawer__foot">
            <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-drawer-close>Close</button>
          </div>
        </div>
      </div>
    </div>
  </div>
  <script>
    async function removeOrder() {
      return KilnUI.confirm({ title: 'Delete order', description: 'This cannot be undone.', danger: true });
    }
  </script>
</body>
</html>
`,
  });

  const healedAudit = auditPlugin(healedRoot, { host: 'web', strict: true, lang: 'en' });
  assert.equal(healedAudit.status, 'static-pass', JSON.stringify(healedAudit, null, 2));
  assert.equal(healedAudit.passed, true);
  assert.equal(healedAudit.strict, true);

  const healedVerify = verifyRuntime([path.join(healedRoot, 'orders.html')], { host: 'web', strict: true });
  assert.equal(healedVerify.status, 'pass', JSON.stringify(healedVerify, null, 2));
  assert.equal(healedVerify.passed, true);
  assert.equal(healedVerify.score, 100);
});
