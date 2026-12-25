import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { auditPlugin, loadKilnRegistry } from '../scripts/audit-plugin.mjs';
import { initProject } from '../scripts/init-project.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const fixture = { kilnRoot: rootDir, host: 'wp', assets: path.join(rootDir, 'dist') };

test('loadKilnRegistry loads valid classes and 152 UI + 8 brand whitelisted icons from dist/', () => {
  const { validClasses, validIcons } = loadKilnRegistry(rootDir);
  assert.ok(validClasses.has('kiln-admin'));
  assert.ok(validClasses.has('kiln-shell'));
  assert.ok(validClasses.has('kiln-tabs'));
  assert.ok(validClasses.has('kiln-btn--primary'));
  assert.ok(validClasses.has('kiln-summary-grid'));
  assert.equal(validIcons.size, 152);
  assert.ok(validIcons.has('plus'));
  assert.ok(!validIcons.has('rocket'));
});

test('bundled example plugin passes audit with zero errors', () => {
  const examplePath = path.join(rootDir, 'docs/examples/kiln-example.php');
  const report = auditPlugin(examplePath, fixture);
  assert.equal(report.errors.length, 0, `Unexpected errors: ${JSON.stringify(report.errors)}`);
});

test('all 12 official store admin reference pages pass strict audit with zero errors and zero warnings', () => {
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

test('auditPlugin catches missing repeater template, missing tag-input hidden value, and suite-store demo dependency', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-struct-test-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'broken-widgets.html'),
      `<div class="kiln-admin">
        <script src="./suite-store.js"></script>
        <div class="kiln-repeater" data-kiln-repeater>
          <div class="kiln-repeater__list" data-kiln-repeater-list></div>
          <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-repeater-add>新增一行</button>
        </div>
        <div class="kiln-tag-input" data-kiln-tag-input>
          <input class="kiln-tag-input__field" type="text">
        </div>
        <div class="kiln-otp" data-kiln-otp>
          <input type="text" class="kiln-otp__cell" maxlength="1">
        </div>
      </div>`
    );
    const report = auditPlugin(tmpDir, { host: 'web', assets: installed, strict: true });
    const rules = new Set(report.errors.map((f) => f.rule));
    assert.ok(rules.has('missing-repeater-template'));
    assert.ok(rules.has('missing-tag-input-value'));
    assert.ok(rules.has('missing-otp-value'));
    assert.ok(rules.has('demo-dependency'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('initProject scaffolds zero-error web and wp projects ready for strict audit', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-init-test-'));
  try {
    const webDir = path.join(tmpDir, 'web-admin');
    const webRes = initProject(webDir, { host: 'web', starter: true, kilnRoot: rootDir });
    assert.ok(fs.existsSync(path.join(webDir, 'index.html')));
    assert.ok(!fs.existsSync(path.join(webDir, 'assets/kiln-ui/css/kiln-ui-wp.min.css')));
    const webAudit = auditPlugin(webDir, { host: 'web', assets: webRes.assetsDest, strict: true });
    assert.equal(webAudit.status, 'static-pass', JSON.stringify(webAudit.findings));

    const wpDir = path.join(tmpDir, 'wp-shop');
    const wpRes = initProject(wpDir, { host: 'wp', prefix: 'acme_shop', starter: true, kilnRoot: rootDir });
    assert.ok(fs.existsSync(path.join(wpDir, 'includes/KilnAssets.php')));
    assert.ok(fs.existsSync(path.join(wpDir, 'acme-shop.php')));
    assert.ok(fs.readFileSync(path.join(wpDir, 'includes/KilnAssets.php'), 'utf8').includes('namespace AcmeShop\\KilnUI;'));
    const wpAudit = auditPlugin(wpDir, { host: 'wp', assets: wpRes.assetsDest, strict: true });
    assert.equal(wpAudit.status, 'static-pass', JSON.stringify(wpAudit.findings));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('auditPlugin supports multiple targets, repeatable --exclude, .kiln/audit.json, --config, and upward assets lookup', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-multi-test-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    const write = (rel, content) => {
      const dest = path.join(tmpDir, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, content);
    };

    // Clean admin pages in two separate locations
    write('admin/settings.php', '<div class="wrap kiln-admin"><div class="kiln-shell"><button type="button" class="kiln-btn kiln-btn--primary">保存</button></div></div>');
    write('includes/AdminPage.php', '<div class="wrap kiln-admin"><div class="kiln-shell"><span class="kiln-badge kiln-badge--success">正常</span></div></div>');

    // Frontend & email files that would fail or trigger uncovered if scanned
    write('public/storefront.scss', '$brand: #ff00ff; .hero { color: $brand; }');
    write('public/legacy.vue', '<template><div class="kiln-invented"></div></template>');
    write('public/bad.php', '<div class="kiln-invented"><script>alert(1)</script></div>');
    write('emails/order-paid.php', '<div style="margin-top: 20px; color: #333;"><button>查看</button></div>');
    fs.symlinkSync(path.join(tmpDir, 'public/storefront.scss'), path.join(tmpDir, 'public/linked.scss'));

    // 1. Subdirectory scan finds parent assets/kiln-ui/manifest.json automatically without --assets
    const subReport = auditPlugin(path.join(tmpDir, 'admin'), { host: 'wp', strict: true });
    assert.equal(subReport.status, 'static-pass', JSON.stringify(subReport));
    assert.equal(subReport.identity.directory, installed);
    assert.deepEqual(subReport.scanned, ['settings.php']);

    // 2. Multiple target paths via API & CLI (also deduplicating overlapping targets)
    const multiReport = auditPlugin(
      [path.join(tmpDir, 'admin'), path.join(tmpDir, 'includes/AdminPage.php'), path.join(tmpDir, 'admin/settings.php')],
      { host: 'wp', strict: true }
    );
    assert.equal(multiReport.status, 'static-pass', JSON.stringify(multiReport));
    assert.deepEqual(multiReport.scanned, ['admin/settings.php', 'includes/AdminPage.php']);

    const cliMulti = spawnSync(
      process.execPath,
      [
        path.join(rootDir, 'scripts/audit-plugin.mjs'),
        path.join(tmpDir, 'admin'),
        path.join(tmpDir, 'includes/AdminPage.php'),
        '--host', 'wp', '--strict', '--json',
      ],
      { encoding: 'utf8' }
    );
    assert.equal(cliMulti.status, 0, cliMulti.stdout + cliMulti.stderr);
    assert.equal(JSON.parse(cliMulti.stdout).status, 'static-pass');

    // 3. Whole project without excludes fails with uncovered & errors
    const unfiltered = auditPlugin(tmpDir, { host: 'wp', strict: true });
    assert.equal(unfiltered.status, 'uncovered');
    assert.ok(unfiltered.gaps.some(g => g.includes('storefront.scss')));

    // 4. Repeatable --exclude via CLI excludes public/, emails/, and *.scss cleanly
    const cliExclude = spawnSync(
      process.execPath,
      [
        path.join(rootDir, 'scripts/audit-plugin.mjs'),
        tmpDir,
        '--host', 'wp',
        '--exclude', 'public/',
        '--exclude', 'emails/',
        '--strict', '--json',
      ],
      { encoding: 'utf8' }
    );
    assert.equal(cliExclude.status, 0, cliExclude.stdout + cliExclude.stderr);
    const exclReport = JSON.parse(cliExclude.stdout);
    assert.equal(exclReport.status, 'static-pass');
    assert.deepEqual(exclReport.scanned, ['admin/settings.php', 'includes/AdminPage.php']);

    // 5. Auto-read .kiln/audit.json with include + exclude
    write('.kiln/audit.json', JSON.stringify({
      include: ['admin/', 'includes/AdminPage.php'],
      exclude: ['*.scss'],
    }));
    write('admin/draft.scss', '.x { color: red; }');
    const cfgReport = auditPlugin(tmpDir, { host: 'wp', strict: true });
    assert.equal(cfgReport.status, 'static-pass', JSON.stringify(cfgReport));
    assert.deepEqual(cfgReport.scanned, ['admin/settings.php', 'includes/AdminPage.php']);

    // In-scope admin violations are STILL caught with zero tolerance under --strict
    write('admin/bad-admin.php', '<div class="kiln-admin"><button class="kiln-btn">漏了type</button></div>');
    const strictFail = auditPlugin(tmpDir, { host: 'wp', strict: true });
    assert.equal(strictFail.status, 'review');
    assert.ok(strictFail.warnings.some(w => w.rule === 'missing-button-type'));
    fs.unlinkSync(path.join(tmpDir, 'admin/bad-admin.php'));

    // 6. Explicit --config overrides auto-discovered .kiln/audit.json
    write('custom-audit.json', JSON.stringify({ include: ['includes/AdminPage.php'] }));
    const customCfg = auditPlugin(tmpDir, { host: 'wp', config: path.join(tmpDir, 'custom-audit.json'), strict: true });
    assert.equal(customCfg.status, 'static-pass');
    assert.deepEqual(customCfg.scanned, ['includes/AdminPage.php']);

    // 7. Missing assets everywhere produces clear uncovered hint
    const orphanDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-orphan-'));
    try {
      fs.writeFileSync(path.join(orphanDir, 'index.html'), '<div class="kiln-admin"></div>');
      const orphanReport = auditPlugin(orphanDir, { host: 'web' });
      assert.equal(orphanReport.status, 'uncovered');
      assert.ok(orphanReport.gaps.some(g => g.includes('--assets')));
    } finally {
      fs.rmSync(orphanDir, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('initProject preserves existing KilnAssets.php unless --force is set and prints complete audit command', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-init-reinit-'));
  try {
    const wpDir = path.join(tmpDir, 'my-shop');
    const first = initProject(wpDir, { host: 'wp', prefix: 'my_shop', assetsDir: 'vendor/kiln-ui', kilnRoot: rootDir });
    assert.ok(first.generated.includes('includes/KilnAssets.php'));
    assert.equal(first.skipped.length, 0);

    // Customize KilnAssets.php and re-run without --force
    const helperPath = path.join(wpDir, 'includes/KilnAssets.php');
    const customMarker = '// custom-plugin-helper-edit';
    fs.appendFileSync(helperPath, `\n${customMarker}\n`);

    const secondCli = spawnSync(
      process.execPath,
      [path.join(rootDir, 'scripts/init-project.mjs'), wpDir, '--host', 'wp', '--prefix', 'my_shop', '--assets-dir', 'vendor/kiln-ui'],
      { encoding: 'utf8' }
    );
    assert.equal(secondCli.status, 0, secondCli.stderr);
    assert.match(secondCli.stdout, /已跳过已存在文件.*--force/);
    assert.match(secondCli.stdout, /--host wp --assets ".*vendor\/kiln-ui" --strict/);
    assert.ok(fs.readFileSync(helperPath, 'utf8').includes(customMarker), 'Existing KilnAssets.php should not be overwritten without --force');

    // Re-run with --force overwrites KilnAssets.php
    const forced = initProject(wpDir, { host: 'wp', prefix: 'my_shop', assetsDir: 'vendor/kiln-ui', force: true, kilnRoot: rootDir });
    assert.ok(forced.generated.includes('includes/KilnAssets.php'));
    assert.equal(forced.skipped.length, 0);
    assert.ok(!fs.readFileSync(helperPath, 'utf8').includes(customMarker), '--force should overwrite KilnAssets.php');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('docs/wp-helper.php open_page supports root_class and actions_html safely while passing strict audit', () => {
  const helperSrc = fs.readFileSync(path.join(rootDir, 'docs/wp-helper.php'), 'utf8');
  assert.match(helperSrc, /function open_page\(\s*string \$title,\s*string \$subtitle = '',\s*string \$shell_class = '',\s*string \$root_class = '',\s*string \$actions_html = ''/s);
  assert.match(helperSrc, /sanitize_html_class/);
  assert.match(helperSrc, /kiln-page-actions/);
  assert.match(helperSrc, /wp_kses\(\s*\$actions_html/);
  const report = auditPlugin(path.join(rootDir, 'docs/wp-helper.php'), fixture);
  assert.equal(report.status, 'static-pass', JSON.stringify(report.findings));
});

test('Round 2 auditor catches query-string icons, multi-container repeater gap, optional-chain methods, nested card tabs, and init-project safety checks', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-r2-audit-'));
  try {
    initProject(tmpDir, { host: 'web', kilnRoot: rootDir });
    const badHtml = path.join(tmpDir, 'bad.html');
    fs.writeFileSync(badHtml, [
      '<div class="kiln-admin">',
      '  <svg><use href="assets/kiln-ui/icons/kiln-ui.svg?v=123#does-not-exist"></use></svg>',
      '  <div class="kiln-card"><div class="kiln-card__body"><div class="kiln-card__tabs"></div></div></div>',
      '  <div data-kiln-repeater><template data-kiln-repeater-template></template></div>',
      '  <div data-kiln-repeater></div>',
      '  <script>KilnUI?.fakeMethod();</script>',
      '</div>',
    ].join('\n'));
    const report = auditPlugin(badHtml, { host: 'web', assets: path.join(tmpDir, 'assets/kiln-ui') });
    const rules = new Set(report.findings.map(f => f.rule));
    assert.ok(rules.has('unknown-kiln-icon'), 'Should catch query-string unknown icon');
    assert.ok(rules.has('nested-card-padding'), 'Should catch kiln-card__body > kiln-card__tabs');
    assert.ok(rules.has('missing-repeater-template'), 'Should catch second repeater missing template');
    assert.ok(rules.has('unknown-kiln-method'), 'Should catch optional-chained unknown KilnUI method');

    // initProject rejects traversal --assets-dir
    assert.throws(
      () => initProject(tmpDir, { host: 'web', assetsDir: '../escape', kilnRoot: rootDir }),
      /不允许越界|必须位于目标项目目录内/
    );

    // Tampered asset & corrupt private-styles.json flagged by --check
    const cssPath = path.join(tmpDir, 'assets/kiln-ui/css/kiln-ui.min.css');
    fs.appendFileSync(cssPath, '\n/* tampered */\n');
    fs.mkdirSync(path.join(tmpDir, '.kiln'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, '.kiln/private-styles.json'), '{not-json');
    const check = initProject(tmpDir, { host: 'web', check: true, kilnRoot: rootDir });
    assert.equal(check.state, 'outdated');
    assert.ok(check.installed.hashMismatches.length >= 1, 'Should detect SHA-256 mismatch');
    assert.equal(check.privateStyles.parseError, true, 'Should detect corrupt private-styles.json');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
