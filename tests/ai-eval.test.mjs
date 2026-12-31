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

test('Scenario 7: Multi-step wizard, sortable gallery, and lightbox product workbench pass strict audit and verify', t => {
  const root = makeFixture(t, {
    'product-workbench.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Product Workbench</title>
  <link rel="stylesheet" href="./assets/kiln-ui/css/kiln-ui.min.css">
  <script defer src="./assets/kiln-ui/js/kiln-ui.min.js"></script>
</head>
<body class="kiln-standalone">
  <div class="kiln-admin">
    <div class="kiln-shell kiln-workbench" data-kiln-workbench>
      <form id="product-form" data-kiln-unsaved-guard class="kiln-stack">
        <header class="kiln-editor-bar">
          <div class="kiln-editor-bar__left">
            <a class="kiln-editor-bar__back" href="#products" aria-label="Back to products">
              <svg class="kiln-icon" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#arrow-left"></use></svg>
            </a>
            <div class="kiln-editor-bar__crumb">
              <a class="kiln-editor-bar__parent" href="#products">Products</a>
              <span class="kiln-editor-bar__sep" aria-hidden="true">/</span>
              <h1 class="kiln-editor-bar__title" id="kiln-main" tabindex="-1">Edit Ceramic Mug</h1>
            </div>
          </div>
          <div class="kiln-editor-bar__actions">
            <span class="kiln-dirty-dot" hidden>Unsaved</span>
            <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-preview-toggle data-kiln-preview-label="Preview" data-kiln-edit-label="Back to edit" data-kiln-hide-label="Hide preview" aria-controls="product-preview">
              <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#eye"></use></svg>
              <span data-kiln-preview-label>Preview</span>
            </button>
            <button type="submit" class="kiln-btn kiln-btn--primary">Save product</button>
          </div>
        </header>

        <ol class="kiln-stepper kiln-stepper--compact" aria-label="Product publish steps">
          <li class="kiln-stepper__step is-done">
            <span class="kiln-stepper__badge"><svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#check"></use></svg></span>
            <span class="kiln-stepper__label">Basic details</span>
          </li>
          <li class="kiln-stepper__step is-active">
            <span class="kiln-stepper__badge">2</span>
            <span class="kiln-stepper__label">Media gallery</span>
          </li>
          <li class="kiln-stepper__step">
            <span class="kiln-stepper__badge">3</span>
            <span class="kiln-stepper__label">Publish</span>
          </li>
        </ol>

        <div class="kiln-workbench__panes">
          <section data-kiln-edit class="kiln-stack" tabindex="-1" aria-label="Product editor">
            <div class="kiln-card">
              <div class="kiln-card__head">
                <h2 class="kiln-card__title">Basic details</h2>
              </div>
              <div class="kiln-card__body kiln-stack">
                <div class="kiln-field">
                  <label class="kiln-label" for="prod-title">Product title</label>
                  <input id="prod-title" name="title" class="kiln-input" type="text" value="Ceramic Mug">
                </div>
              </div>
            </div>

            <div class="kiln-card">
              <div class="kiln-card__head">
                <h2 class="kiln-card__title">Media gallery</h2>
              </div>
              <div class="kiln-card__body">
                <div class="kiln-gallery-grid kiln-gallery-grid--hero" data-kiln-gallery>
                  <div class="kiln-gallery-tile" data-kiln-lightbox data-kiln-lightbox-group="product" data-kiln-lightbox-caption="Primary angle">
                    <img src="./media/mug-front.jpg" alt="Ceramic Mug front view">
                    <span class="kiln-gallery-tile__badge">Cover</span>
                    <button type="button" class="kiln-gallery-tile__del" data-kiln-lightbox-ignore aria-label="Remove front image">
                      <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#trash-2"></use></svg>
                    </button>
                  </div>
                  <div class="kiln-gallery-tile" data-kiln-lightbox data-kiln-lightbox-group="product" data-kiln-lightbox-caption="Detail angle">
                    <img src="./media/mug-side.jpg" alt="Ceramic Mug side view">
                    <button type="button" class="kiln-gallery-tile__del" data-kiln-lightbox-ignore aria-label="Remove side image">
                      <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#trash-2"></use></svg>
                    </button>
                  </div>
                  <button type="button" class="kiln-gallery-add" aria-label="Add product image">
                    <svg class="kiln-icon" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#plus"></use></svg>
                    <span>Add image</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          <aside id="product-preview" data-kiln-preview class="kiln-workbench__preview" tabindex="-1" aria-label="Storefront preview" hidden>
            <div class="kiln-card">
              <div class="kiln-card__head">
                <h2 class="kiln-card__title">Storefront preview</h2>
              </div>
              <div class="kiln-card__body">
                <p class="kiln-multiline">Ceramic Mug — ready to publish with 2 gallery photos.</p>
              </div>
            </div>
          </aside>
        </div>
      </form>
    </div>
  </div>
  <script>
    document.addEventListener('DOMContentLoaded', () => {
      const form = document.getElementById('product-form');
      if (form) KilnUI.forms.markClean(form);
    });
  </script>
</body>
</html>
`,
  });

  const audit = auditPlugin(root, { host: 'web', strict: true, lang: 'en' });
  assert.equal(audit.status, 'static-pass', JSON.stringify(audit, null, 2));
  assert.equal(audit.passed, true);

  const verify = verifyRuntime([path.join(root, 'product-workbench.html')], { host: 'web', strict: true });
  assert.equal(verify.status, 'pass', JSON.stringify(verify, null, 2));
  assert.equal(verify.passed, true);
  assert.equal(verify.score, 100);
});

test('Scenario 8: AI-native workbench with field assist, thought trace, stream, and stage passes strict gates', t => {
  const root = makeFixture(t, {
    'ai-workbench.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>AI Copy Workbench</title>
  <link rel="stylesheet" href="./assets/kiln-ui/css/kiln-ui.min.css">
  <script defer src="./assets/kiln-ui/js/kiln-ui.min.js"></script>
</head>
<body class="kiln-standalone">
  <div class="kiln-admin">
    <div class="kiln-shell kiln-stack">
      <div class="kiln-page-header">
        <div class="kiln-page-header__copy">
          <h1 class="kiln-title">AI Copy Studio</h1>
          <p class="kiln-subtitle">Draft, inspect reasoning, and stream product copy.</p>
        </div>
        <div class="kiln-page-actions">
          <button type="button" id="run-stage" class="kiln-btn kiln-btn--primary">
            <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#sparkles"></use></svg>
            Generate brief
          </button>
        </div>
      </div>

      <div class="kiln-card">
        <div class="kiln-card__body kiln-stack">
          <div class="kiln-field">
            <label class="kiln-label" for="ai-copy-input">Product description</label>
            <div class="kiln-ai-field" id="copy-ai-field" data-kiln-ai-field>
              <textarea id="ai-copy-input" name="copy" class="kiln-textarea" rows="4" placeholder="Write draft copy or rough notes..."></textarea>
              <div class="kiln-ai-field__bar">
                <div class="kiln-ai-field__chips">
                  <button type="button" class="kiln-ai-field__chip" data-kiln-ai-action="translate">Translate</button>
                  <button type="button" class="kiln-ai-field__chip" data-kiln-ai-action="polish">Polish copy</button>
                </div>
                <div class="kiln-ai-field__actions">
                  <button type="button" class="kiln-ai-field__undo" data-kiln-ai-undo hidden>Undo</button>
                  <button type="button" class="kiln-ai-field__btn" data-kiln-ai-trigger>
                    <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#sparkles"></use></svg>
                    <span>AI Polish</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <details class="kiln-ai-thought" open>
            <summary class="kiln-ai-thought__head">
              <span>Reasoning steps</span>
              <svg class="kiln-icon kiln-icon--sm kiln-ai-thought__caret" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#chevron-right"></use></svg>
            </summary>
            <div class="kiln-ai-thought__body">Reviewed product specs and tone guidelines.</div>
          </details>

          <div id="ai-output" class="kiln-ai-stream" aria-live="polite"></div>
          <div id="ai-stage-host"></div>
        </div>
      </div>
    </div>
  </div>
  <script src="./ai-workbench.js"></script>
</body>
</html>
`,
    'ai-workbench.js': `document.addEventListener('DOMContentLoaded', () => {
  const field = document.getElementById('copy-ai-field');
  const streamTarget = document.getElementById('ai-output');
  const stageHost = document.getElementById('ai-stage-host');
  const runBtn = document.getElementById('run-stage');

  if (field) {
    field.addEventListener('kiln:ai-trigger', async () => {
      KilnUI.aiField.setLoading(field, true);
      KilnUI.aiField.applyResult(field, 'Handcrafted stoneware mug fired at 1280C.');
      KilnUI.aiField.setLoading(field, false);
    });
  }

  if (runBtn && streamTarget && stageHost) {
    runBtn.addEventListener('click', () => {
      const stage = KilnUI.aiStage.mount(stageHost, { theme: 'light', palette: 'brand' });
      KilnUI.aiStream(streamTarget, { text: 'Streaming polished brief ready for review.' });
      stage.destroy();
    });
  }
});
`,
  });

  const audit = auditPlugin(root, { host: 'web', strict: true, lang: 'en' });
  assert.equal(audit.status, 'static-pass', JSON.stringify(audit, null, 2));
  assert.equal(audit.passed, true);

  const verify = verifyRuntime([path.join(root, 'ai-workbench.html'), path.join(root, 'ai-workbench.js')], { host: 'web', strict: true });
  assert.equal(verify.status, 'pass', JSON.stringify(verify, null, 2));
  assert.equal(verify.passed, true);
  assert.equal(verify.score, 100);
});

test('Scenario 9: Modern framework dynamic class bindings catch typos with suggestions and heal cleanly', t => {
  const brokenRoot = makeFixture(t, {
    'src/ReactActions.tsx': `import React from 'react';
import clsx from 'clsx';

export function ReactActions({ active = true }: { active?: boolean }) {
  return (
    <div className="kiln-admin">
      <div className="kiln-shell">
        <button type="button" className={clsx('kiln-bttn', active && 'kiln-btn--primary')}>
          Save
        </button>
      </div>
    </div>
  );
}
`,
    'src/VueBadge.vue': `<script setup>
const hasError = true;
</script>
<template>
  <div class="kiln-admin">
    <div class="kiln-shell">
      <span class="kiln-badge" :class="{ 'kiln-badge--err': hasError }">Status</span>
    </div>
  </div>
</template>
`,
    'src/SvelteCard.svelte': `<script>
  let highlighted = true;
</script>
<div class="kiln-admin">
  <div class="kiln-shell">
    <div class="kiln-card">
      <div class:kiln-card__heeder={highlighted}>Summary</div>
    </div>
  </div>
</div>
`,
    'src/dom-helper.js': `export function markTrigger(el) {
  el.classList.add('kiln-bttn');
}
`,
  });

  const brokenAudit = auditPlugin(brokenRoot, { host: 'web', strict: true, lang: 'en' });
  assert.equal(brokenAudit.passed, false);

  const findTypo = (fileSub, token) =>
    brokenAudit.errors.find(f => f.rule === 'unknown-kiln-class' && f.file.includes(fileSub) && f.message.includes(token));

  const reactHit = findTypo('ReactActions.tsx', 'kiln-bttn');
  assert.ok(reactHit, `Expected React clsx typo finding, got: ${JSON.stringify(brokenAudit.errors)}`);
  assert.ok(reactHit.suggestions?.includes('kiln-btn'), `Expected kiln-btn suggestion for React: ${JSON.stringify(reactHit)}`);

  const vueHit = findTypo('VueBadge.vue', 'kiln-badge--err');
  assert.ok(vueHit, `Expected Vue :class typo finding, got: ${JSON.stringify(brokenAudit.errors)}`);
  assert.ok(Array.isArray(vueHit.suggestions) && vueHit.suggestions.length > 0, `Expected suggestions for Vue: ${JSON.stringify(vueHit)}`);

  const svelteHit = findTypo('SvelteCard.svelte', 'kiln-card__heeder');
  assert.ok(svelteHit, `Expected Svelte class: typo finding, got: ${JSON.stringify(brokenAudit.errors)}`);
  assert.ok(svelteHit.suggestions?.includes('kiln-card__head'), `Expected kiln-card__head suggestion for Svelte: ${JSON.stringify(svelteHit)}`);

  const jsHit = findTypo('dom-helper.js', 'kiln-bttn');
  assert.ok(jsHit, `Expected classList.add typo finding, got: ${JSON.stringify(brokenAudit.errors)}`);
  assert.ok(jsHit.suggestions?.includes('kiln-btn'), `Expected kiln-btn suggestion for JS: ${JSON.stringify(jsHit)}`);

  // Healed version passes both strict gates at 100/100
  const healedRoot = makeFixture(t, {
    'src/ReactActions.tsx': `import React from 'react';
import clsx from 'clsx';

export function ReactActions({ active = true }: { active?: boolean }) {
  return (
    <div className="kiln-admin">
      <div className="kiln-shell">
        <button type="button" className={clsx('kiln-btn', active && 'kiln-btn--primary')}>
          Save
        </button>
      </div>
    </div>
  );
}
`,
    'src/VueBadge.vue': `<script setup>
const hasError = true;
</script>
<template>
  <div class="kiln-admin">
    <div class="kiln-shell">
      <span class="kiln-badge" :class="{ 'kiln-badge--danger': hasError }">Status</span>
    </div>
  </div>
</template>
`,
    'src/SvelteCard.svelte': `<script>
  let highlighted = true;
</script>
<div class="kiln-admin">
  <div class="kiln-shell">
    <div class="kiln-card">
      <div class:kiln-card__head={highlighted}>Summary</div>
    </div>
  </div>
</div>
`,
    'src/dom-helper.js': `export function markTrigger(el) {
  el.classList.add('kiln-btn');
}
`,
  });

  const healedAudit = auditPlugin(healedRoot, { host: 'web', strict: true, lang: 'en' });
  assert.equal(healedAudit.status, 'static-pass', JSON.stringify(healedAudit, null, 2));
  assert.equal(healedAudit.passed, true);

  const healedVerify = verifyRuntime([path.join(healedRoot, 'src')], { host: 'web', strict: true });
  assert.equal(healedVerify.status, 'pass', JSON.stringify(healedVerify, null, 2));
  assert.equal(healedVerify.passed, true);
  assert.equal(healedVerify.score, 100);
});

test('Scenario 10: Enterprise multi-root security admin with watermark, command palette, copy, and toast passes strict gates', t => {
  const root = makeFixture(t, {
    'enterprise.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Security Console</title>
  <link rel="stylesheet" href="./assets/kiln-ui/css/kiln-ui.min.css">
  <script defer src="./assets/kiln-ui/js/kiln-ui.min.js"></script>
</head>
<body class="kiln-standalone">
  <div id="admin-root-main" class="kiln-admin">
    <div class="kiln-shell kiln-stack">
      <div class="kiln-page-header">
        <div class="kiln-page-header__copy">
          <h1 class="kiln-title">Security Policies</h1>
          <p class="kiln-subtitle">Audit watermarks, command shortcuts, and retention settings.</p>
        </div>
        <div class="kiln-page-actions">
          <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-command-open="app-command">Command palette</button>
          <button type="button" id="copy-audit-id" class="kiln-btn kiln-btn--secondary">
            <svg class="kiln-icon kiln-icon--sm" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#copy"></use></svg>
            Copy policy ID
          </button>
        </div>
      </div>

      <form id="security-form" data-kiln-unsaved-guard class="kiln-stack">
        <div class="kiln-card" data-kiln-watermark="Acme Internal" data-kiln-watermark-sub="SecOps" data-kiln-watermark-opacity="0.12" data-kiln-watermark-gap="180">
          <div class="kiln-card__head">
            <h2 class="kiln-card__title">Retention Policy</h2>
          </div>
          <div class="kiln-card__body kiln-stack">
            <div class="kiln-field">
              <label class="kiln-label" for="retention-days">Audit log retention (days)</label>
              <input id="retention-days" name="retention_days" class="kiln-input kiln-num" type="number" value="90">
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
            <button type="submit" class="kiln-btn kiln-btn--primary">Save policy</button>
          </div>
        </div>
      </form>

      <div class="kiln-command" id="app-command" data-kiln-command="default" aria-hidden="true" hidden>
        <div class="kiln-command__panel" role="dialog" aria-modal="true" aria-label="Command palette">
          <div class="kiln-command__head">
            <input type="search" class="kiln-command__input" data-kiln-command-input placeholder="Search commands..." aria-label="Search commands">
            <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--sm" data-kiln-command-close>Esc</button>
          </div>
          <div class="kiln-command__list" role="listbox">
            <div class="kiln-command__group">
              <div class="kiln-command__group-label">Security</div>
              <button type="button" class="kiln-command__item" role="option" data-value="export-logs">
                <span>Export audit logs</span>
                <span class="kiln-command__item-meta">Action</span>
              </button>
            </div>
            <div class="kiln-command__empty" hidden>No matching commands.</div>
          </div>
          <div class="kiln-command__foot">Enter Run · Esc Close</div>
        </div>
      </div>
    </div>
  </div>

  <div id="admin-root-side" class="kiln-admin kiln-admin--embedded">
    <div class="kiln-shell kiln-shell--narrow">
      <div class="kiln-card" data-kiln-watermark="Confidential">
        <div class="kiln-card__head">
          <h2 class="kiln-card__title">Compliance Snapshot</h2>
        </div>
        <div class="kiln-card__body">
          <p class="kiln-mono">POL-2026-091</p>
        </div>
      </div>
    </div>
  </div>

  <script src="./enterprise.js"></script>
</body>
</html>
`,
    'enterprise.js': `document.addEventListener('DOMContentLoaded', () => {
  const mainRoot = document.getElementById('admin-root-main');
  const form = document.getElementById('security-form');
  const copyBtn = document.getElementById('copy-audit-id');

  if (copyBtn && mainRoot) {
    copyBtn.addEventListener('click', async () => {
      await KilnUI.copy('POL-2026-091', { root: mainRoot });
      KilnUI.toast.show('Saved', { type: 'success', root: mainRoot });
    });
  }

  if (form && mainRoot) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      KilnUI.forms.markClean(form);
      KilnUI.toast.show('Saved', { type: 'success', root: mainRoot });
    });
  }
});
`,
  });

  const audit = auditPlugin(root, { host: 'web', strict: true, lang: 'en' });
  assert.equal(audit.status, 'static-pass', JSON.stringify(audit, null, 2));
  assert.equal(audit.passed, true);

  const verify = verifyRuntime([path.join(root, 'enterprise.html'), path.join(root, 'enterprise.js')], { host: 'web', strict: true });
  assert.equal(verify.status, 'pass', JSON.stringify(verify, null, 2));
  assert.equal(verify.passed, true);
  assert.equal(verify.score, 100);
});

test('Scenario 11: Enterprise campaign scheduler, RBAC permission tree, and print slip catch wiring defects and heal cleanly', t => {
  const brokenRoot = makeFixture(t, {
    'campaign-rbac.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Campaign Access &amp; Schedule</title>
  <link rel="stylesheet" href="./assets/kiln-ui/css/kiln-ui.min.css">
  <script defer src="./assets/kiln-ui/js/kiln-ui.min.js"></script>
</head>
<body class="kiln-standalone">
  <div class="kiln-admin">
    <div class="kiln-shell kiln-stack">
      <div class="kiln-card">
        <div class="kiln-card__head"><h1 class="kiln-card__title">Broken Draft</h1></div>
        <div class="kiln-card__body kiln-stack">
          <div class="kiln-date-picker" data-kiln-date-picker data-kiln-time="true" data-kiln-minute-step="5">
            <button type="button" class="kiln-date-picker__trigger">Select launch time</button>
          </div>
          <div class="kiln-date-range" data-kiln-date-range>
            <input type="hidden" name="window_start" data-kiln-date-start>
          </div>
          <ul class="kiln-tree kiln-tree--bordered" data-kiln-tree-checkable role="tree" aria-label="Campaign scopes">
            <li class="kiln-tree__item" role="treeitem" aria-expanded="true">
              <div class="kiln-tree__row"><span class="kiln-tree__label">Campaigns</span></div>
              <ul class="kiln-tree__group" role="group">
                <li>Unwrapped permission node</li>
              </ul>
            </li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</body>
</html>
`,
  });

  const brokenAudit = auditPlugin(brokenRoot, { host: 'web', strict: true, lang: 'en' });
  assert.equal(brokenAudit.passed, false);
  const brokenRules = findingRules(brokenAudit);
  for (const expectedRule of [
    'missing-date-picker-input',
    'missing-date-range-inputs',
    'internal-kiln-class',
    'tree-missing-attr',
    'tree-bare-item',
  ]) {
    assert.ok(brokenRules.includes(expectedRule), `Expected ${expectedRule} in ${JSON.stringify(brokenAudit.findings)}`);
    const hit = brokenAudit.findings.find(f => f.rule === expectedRule);
    assert.ok(hit.hint && hit.spec, `Expected actionable hint and spec for ${expectedRule}`);
  }

  const healedRoot = makeFixture(t, {
    'campaign-rbac.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Campaign Schedule &amp; RBAC Approval</title>
  <link rel="stylesheet" href="./assets/kiln-ui/css/kiln-ui.min.css">
  <script defer src="./assets/kiln-ui/js/kiln-ui.min.js"></script>
</head>
<body class="kiln-standalone">
  <main class="kiln-admin">
    <div class="kiln-shell kiln-shell--wide kiln-stack kiln-stack--lg">
      <header class="kiln-print-only kiln-stack kiln-stack--sm" aria-label="Printable approval slip header">
        <div class="kiln-cluster kiln-cluster--between">
          <div>
            <p class="kiln-kicker">ACME COMMERCE · CAMPAIGN APPROVAL SLIP</p>
            <h2 class="kiln-title">Q1 Launch Schedule &amp; Role Scope</h2>
          </div>
          <span class="kiln-mono">CMP-2027-015</span>
        </div>
        <hr class="kiln-divider">
      </header>

      <header class="kiln-page-header">
        <div class="kiln-page-header__copy">
          <h1 class="kiln-title">Campaign Schedule &amp; Role Access</h1>
          <p class="kiln-subtitle">Coordinate launch windows, assign approver capabilities, and print a clean audit slip.</p>
        </div>
        <div class="kiln-page-actions kiln-no-print">
          <button type="button" id="cmp-print-btn" class="kiln-btn kiln-btn--secondary">
            <svg class="kiln-icon" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#printer"></use></svg>
            <span>Print Approval Slip</span>
          </button>
        </div>
      </header>

      <form id="campaign-rbac-form" class="kiln-stack kiln-stack--lg" data-kiln-unsaved-guard>
        <section class="kiln-card" aria-labelledby="cmp-schedule-head">
          <header class="kiln-card__head">
            <div>
              <h2 class="kiln-card__title" id="cmp-schedule-head">Launch Schedule</h2>
              <p class="kiln-card__desc">Pick the exact go-live timestamp and active reporting window.</p>
            </div>
          </header>
          <div class="kiln-card__body kiln-grid">
            <div class="kiln-field">
              <span class="kiln-label" id="cmp-launch-label">Scheduled launch time</span>
              <div class="kiln-date-picker" id="cmp-launch-picker" data-kiln-date-picker data-kiln-time="true" data-kiln-minute-step="5" data-kiln-presets="now,tomorrow,next7" data-kiln-placeholder="Select launch date and time…" aria-label="Scheduled launch time" aria-labelledby="cmp-launch-label">
                <input type="hidden" name="launch_at" value="2027-01-15T09:00">
              </div>
            </div>
            <div class="kiln-field">
              <span class="kiln-label" id="cmp-window-label">Campaign reporting window</span>
              <div class="kiln-date-range" id="cmp-window-picker" data-kiln-date-range data-placeholder="Select campaign window…" aria-label="Campaign reporting window" aria-labelledby="cmp-window-label">
                <input type="hidden" name="window_start" value="2027-01-15" data-kiln-date-start>
                <input type="hidden" name="window_end" value="2027-01-31" data-kiln-date-end>
              </div>
            </div>
          </div>
        </section>

        <section class="kiln-card" aria-labelledby="cmp-tree-head">
          <header class="kiln-card__head">
            <div>
              <h2 class="kiln-card__title" id="cmp-tree-head">Role Permission Tree</h2>
              <p class="kiln-card__desc">Grant campaign and billing scopes with tri-state parent-child cascading.</p>
            </div>
          </header>
          <div class="kiln-card__body kiln-stack">
            <ul class="kiln-tree kiln-tree--bordered kiln-tree--lined" id="cmp-perm-tree" data-kiln-tree data-kiln-tree-checkable role="tree" aria-label="Campaign RBAC permissions">
              <li class="kiln-tree__item" role="treeitem" aria-expanded="true" data-value="campaigns">
                <div class="kiln-tree__row">
                  <button type="button" class="kiln-tree__toggle" aria-label="Toggle Campaigns">
                    <svg class="kiln-icon" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#chevron-right"></use></svg>
                  </button>
                  <input type="checkbox" class="kiln-checkbox kiln-tree__check" name="scopes[]" value="campaigns" aria-label="Campaigns">
                  <span class="kiln-tree__label">Campaigns</span>
                  <span class="kiln-tree__meta">2 scopes</span>
                </div>
                <ul class="kiln-tree__group" role="group">
                  <li class="kiln-tree__item" role="treeitem" data-value="campaigns.schedule">
                    <div class="kiln-tree__row">
                      <span class="kiln-tree__spacer" aria-hidden="true"></span>
                      <input type="checkbox" class="kiln-checkbox kiln-tree__check" name="scopes[]" value="campaigns.schedule" aria-label="Schedule launches" checked>
                      <span class="kiln-tree__label">Schedule launches</span>
                    </div>
                  </li>
                  <li class="kiln-tree__item" role="treeitem" data-value="campaigns.publish">
                    <div class="kiln-tree__row">
                      <span class="kiln-tree__spacer" aria-hidden="true"></span>
                      <input type="checkbox" class="kiln-checkbox kiln-tree__check" name="scopes[]" value="campaigns.publish" aria-label="Publish storefront banners">
                      <span class="kiln-tree__label">Publish storefront banners</span>
                    </div>
                  </li>
                </ul>
              </li>
              <li class="kiln-tree__item" role="treeitem" aria-expanded="true" data-value="approvals">
                <div class="kiln-tree__row">
                  <button type="button" class="kiln-tree__toggle" aria-label="Toggle Approvals">
                    <svg class="kiln-icon" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#chevron-right"></use></svg>
                  </button>
                  <input type="checkbox" class="kiln-checkbox kiln-tree__check" name="scopes[]" value="approvals" aria-label="Approvals">
                  <span class="kiln-tree__label">Approvals</span>
                  <span class="kiln-tree__meta">1 scope</span>
                </div>
                <ul class="kiln-tree__group" role="group">
                  <li class="kiln-tree__item" role="treeitem" data-value="approvals.audit">
                    <div class="kiln-tree__row">
                      <span class="kiln-tree__spacer" aria-hidden="true"></span>
                      <input type="checkbox" class="kiln-checkbox kiln-tree__check" name="scopes[]" value="approvals.audit" aria-label="Export signed audit slips" checked>
                      <span class="kiln-tree__label">Export signed audit slips</span>
                    </div>
                  </li>
                </ul>
              </li>
            </ul>
            <span class="kiln-hint" id="cmp-scope-summary">2 of 3 scopes selected.</span>
          </div>
        </section>

        <div class="kiln-save-bar kiln-no-print" data-kiln-save-bar>
          <div class="kiln-save-bar__info">
            <span class="kiln-save-bar__dot" aria-hidden="true"></span>
            <span>Unsaved schedule or permission edits</span>
          </div>
          <div class="kiln-save-bar__actions">
            <button type="reset" class="kiln-btn kiln-btn--secondary">Discard</button>
            <button type="submit" class="kiln-btn kiln-btn--primary">Save policy</button>
          </div>
        </div>
      </form>

      <footer class="kiln-print-only kiln-stack kiln-stack--sm" aria-label="Printable approval slip footer">
        <hr class="kiln-divider">
        <div class="kiln-cluster kiln-cluster--between">
          <span class="kiln-hint">Signed off by Marketing Ops</span>
          <span class="kiln-hint">Generated via Kiln UI print stylesheet</span>
        </div>
      </footer>
    </div>
  </main>

  <script src="./campaign-rbac.js"></script>
</body>
</html>
`,
    'campaign-rbac.js': `document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('campaign-rbac-form');
  const tree = document.getElementById('cmp-perm-tree');
  const summary = document.getElementById('cmp-scope-summary');
  const printBtn = document.getElementById('cmp-print-btn');

  if (tree && summary) {
    tree.addEventListener('kiln:tree-change', event => {
      const count = Array.isArray(event.detail?.leafValues) ? event.detail.leafValues.length : 0;
      summary.textContent = count + ' of 3 scopes selected.';
    });
  }

  if (printBtn) {
    printBtn.addEventListener('click', () => {
      if (typeof window.print === 'function') window.print();
    });
  }

  if (form) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      KilnUI.forms.markClean(form);
      KilnUI.toast.show('Campaign schedule and scopes saved', { type: 'success' });
    });
  }
});
`,
  });

  const healedAudit = auditPlugin(healedRoot, { host: 'web', strict: true, lang: 'en' });
  assert.equal(healedAudit.status, 'static-pass', JSON.stringify(healedAudit, null, 2));
  assert.equal(healedAudit.passed, true);
  assert.equal(healedAudit.errors.length, 0);
  assert.equal(healedAudit.warnings.length, 0);

  const healedVerify = verifyRuntime(
    [path.join(healedRoot, 'campaign-rbac.html'), path.join(healedRoot, 'campaign-rbac.js')],
    { host: 'web', strict: true }
  );
  assert.equal(healedVerify.status, 'pass', JSON.stringify(healedVerify, null, 2));
  assert.equal(healedVerify.passed, true);
  assert.equal(healedVerify.score, 100);
});
