import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditPlugin, loadKilnRegistry } from '../scripts/audit-plugin.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const fixture = { kilnRoot: rootDir, host: 'wp', assets: path.join(rootDir, 'dist') };

test('loadKilnRegistry loads valid classes and 49 whitelisted icons from dist/', () => {
  const { validClasses, validIcons } = loadKilnRegistry(rootDir);
  assert.ok(validClasses.has('kiln-admin'));
  assert.ok(validClasses.has('kiln-shell'));
  assert.ok(validClasses.has('kiln-tabs'));
  assert.ok(validClasses.has('kiln-btn--primary'));
  assert.ok(validClasses.has('kiln-summary-grid'));
  assert.equal(validIcons.size, 49);
  assert.ok(validIcons.has('plus'));
  assert.ok(!validIcons.has('rocket'));
});

test('bundled example plugin passes audit with zero errors', () => {
  const examplePath = path.join(rootDir, 'docs/examples/kiln-example.php');
  const report = auditPlugin(examplePath, fixture);
  assert.equal(report.errors.length, 0, `Unexpected errors: ${JSON.stringify(report.errors)}`);
});

test('all 4 official page templates pass strict audit with zero errors and zero warnings', () => {
  const templatesDir = path.join(rootDir, 'docs/templates');
  const report = auditPlugin(templatesDir, fixture);
  assert.equal(report.status, 'static-pass');
  assert.equal(report.findings.length, 0, `Unexpected template findings: ${JSON.stringify(report.findings)}`);
});

test('auditPlugin catches invented classes, unknown icons, native dialogs, inline layout styles, and bloated CSS', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-audit-test-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });
    const project = { host: 'wp', assets: installed };
    // 1. Clean plugin files should not trigger false positives
    fs.writeFileSync(
      path.join(tmpDir, 'clean.php'),
      `<?php
      <div class="wrap kiln-admin my-plugin-admin">
        <div class="kiln-shell kiln-stack">
          <button type="button" class="kiln-btn kiln-btn--primary">
            <svg class="kiln-icon" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#plus"></use></svg>
            新建规则
          </button>
          <div class="kiln-progress"><div class="kiln-progress__bar" style="width: 45%"></div></div>
          <span class="kiln-badge kiln-badge--<?php echo esc_attr($status); ?>">状态</span>
        </div>
      </div>
      <script>
        KilnUI.confirm({ title: '删除规则', danger: true });
      </script>
      `
    );

    fs.writeFileSync(
      path.join(tmpDir, 'clean.css'),
      `.my-plugin-admin.kiln-admin {
        --kiln-primary: #2271b1;
        --kiln-primary-hover: #135e96;
      }
      :where(.kiln-admin a) { text-decoration: none; }
      `
    );

    const cleanReport = auditPlugin(path.join(tmpDir, 'clean.php'), project);
    assert.equal(cleanReport.findings.length, 0, `Unexpected clean.php findings: ${JSON.stringify(cleanReport.findings)}`);

    const cleanCssReport = auditPlugin(path.join(tmpDir, 'clean.css'), project);
    assert.equal(cleanCssReport.findings.length, 0, `Unexpected clean.css findings: ${JSON.stringify(cleanCssReport.findings)}`);

    // 2. Violating files should be caught accurately
    fs.writeFileSync(
      path.join(tmpDir, 'bad.php'),
      `<?php
      <div class="kiln-admin">
        <div class="kiln-magic-box" style="margin-top: 18px; display: flex; gap: 12px;">
          <button class="kiln-btn kiln-btn--primary">
            <svg class="kiln-icon"><use href="./kiln-ui.svg#rocket"></use></svg>
          </button>
        </div>
        <div class="kiln-card__body">
          <div class="kiln-table-wrap"></div>
        </div>
        <div class="kiln-drawer__body">
          <section class="kiln-card"></section>
        </div>
      </div>
      <script>
        if (confirm('确定删除吗？')) { alert('已删除'); }
      </script>
      `
    );

    const bloatedRules = Array.from({ length: 32 }, (_, i) => `.my-box-${i} { width: 100%; }`).join('\n');
    fs.writeFileSync(
      path.join(tmpDir, 'bad.css'),
      `.kiln-admin a { color: #ff0000; font-size: 13.5px; }
      ${bloatedRules}
      `
    );

    const report = auditPlugin(tmpDir, project);
    const rules = new Set(report.findings.map((f) => f.rule));

    assert.ok(rules.has('unknown-kiln-class'), 'Should flag unknown-kiln-class');
    assert.ok(rules.has('unknown-kiln-icon'), 'Should flag unknown-kiln-icon');
    assert.ok(rules.has('native-dialog'), 'Should flag native-dialog');
    assert.ok(rules.has('missing-button-type'), 'Should flag missing-button-type');
    assert.ok(rules.has('inline-layout-style'), 'Should flag inline-layout-style');
    assert.ok(rules.has('unsafe-kiln-link-override'), 'Should flag unsafe-kiln-link-override');
    assert.ok(rules.has('subpixel-font-size'), 'Should flag subpixel-font-size');
    assert.ok(rules.has('hardcoded-color'), 'Should flag hardcoded-color');
    assert.ok(rules.has('custom-css-bloat'), 'Should flag custom-css-bloat');
    assert.ok(rules.has('nested-card-padding'), 'Should flag nested-card-padding');
    assert.ok(rules.has('nested-drawer-card'), 'Should flag nested-drawer-card');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
