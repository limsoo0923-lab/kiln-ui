import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { auditPlugin, fixAuditFindings, loadKilnRegistry } from '../scripts/audit-plugin.mjs';
import { digest } from '../scripts/audit-policy.mjs';
import { initProject } from '../scripts/init-project.mjs';
import { handleRpcMessage, MCP_TOOLS } from '../scripts/mcp-server.mjs';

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

test('Vue and Svelte SFC scanning supports nested templates, style lang gaps, dynamic class manual hints, and exact line numbers', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-sfc-test-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    const write = (rel, content) => {
      const dest = path.join(tmpDir, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, content);
      return dest;
    };

    // 1. Clean Vue 3 SFC with nested <template v-if>, <script setup>, plain <style scoped>
    const cleanVue = write('CleanPage.vue', `<template>
  <div class="kiln-admin">
    <div class="kiln-shell kiln-stack">
      <template v-if="ready">
        <div class="kiln-card" :class="{ 'is-active': active }">
          <button type="button" class="kiln-btn kiln-btn--primary">
            <svg class="kiln-icon" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#plus"></use></svg>
            Add
          </button>
        </div>
      </template>
    </div>
  </div>
</template>
<script setup lang="ts">
const ready = true;
const active = false;
</script>
<style scoped>
.my-vue-admin.kiln-admin { --kiln-primary: #2271b1; }
</style>
`);
    const vueCleanRes = auditPlugin(cleanVue, { host: 'web', assets: installed, strict: true });
    assert.equal(vueCleanRes.status, 'static-pass', JSON.stringify(vueCleanRes));
    assert.equal(vueCleanRes.passed, true);
    assert.equal(vueCleanRes.gaps.length, 0);
    assert.ok(vueCleanRes.manual.some(m => m.includes(':class')), 'Should record Vue :class in manual[]');

    // 2. Violating Vue SFC with exact line numbers & plain <style scoped> CSS audit
    const badVue = write('BadPage.vue', `<template>
  <div class="kiln-admin">
    <template v-if="show">
      <div class="kiln-not-real">
        <button class="kiln-btn">Save</button>
      </div>
    </template>
  </div>
</template>
<script setup>
const fake = () => confirm('really?');
</script>
<style scoped>
.vue-local-box {
  color: #123456;
}
</style>
`);
    const vueBadRes = auditPlugin(badVue, { host: 'web', assets: installed });
    const badVueByRule = Object.fromEntries(vueBadRes.findings.map(f => [f.rule, f]));
    assert.equal(badVueByRule['unknown-kiln-class']?.line, 4);
    assert.equal(badVueByRule['missing-button-type']?.line, 5);
    assert.equal(badVueByRule['native-dialog']?.line, 11);
    assert.equal(badVueByRule['hardcoded-color']?.line, 14);
    assert.ok(badVueByRule['private-style']);

    // 3. Vue SFC with <style lang="scss"> reports uncovered gap & exit code 2
    const scssVue = write('ScssPage.vue', `<template>
  <div class="kiln-admin"><div class="kiln-shell"></div></div>
</template>
<style lang="scss" scoped>
$c: #ff0000;
.box { color: $c; }
</style>
`);
    const scssRes = auditPlugin(scssVue, { host: 'web', assets: installed });
    assert.equal(scssRes.status, 'uncovered');
    assert.equal(scssRes.passed, false);
    assert.ok(scssRes.gaps.some(g => g.includes('scss')));

    // 4. Clean Svelte SFC with class: directive and plain <style>
    const cleanSvelte = write('Settings.svelte', `<script>
  let open = true;
</script>

<div class="kiln-admin">
  <div class="kiln-shell kiln-stack">
    {#if open}
      <div class="kiln-card" class:is-open={open}>
        <button type="button" class="kiln-btn kiln-btn--primary" on:click={() => { if (1 > 0) open = !open; }}>
          Toggle
        </button>
      </div>
    {/if}
  </div>
</div>

<style>
  .my-svelte.kiln-admin { --kiln-primary: #2271b1; }
</style>
`);
    const svelteCleanRes = auditPlugin(cleanSvelte, { host: 'web', assets: installed, strict: true });
    assert.equal(svelteCleanRes.status, 'static-pass', JSON.stringify(svelteCleanRes));
    assert.equal(svelteCleanRes.passed, true);
    assert.ok(svelteCleanRes.manual.some(m => m.includes('class:')), 'Should record Svelte class: in manual[]');

    // 5. Violating Svelte SFC with <style lang="less">
    const badSvelte = write('Bad.svelte', `<script>
  const run = () => alert('x');
</script>
<div class="kiln-admin"><span class="kiln-ghost-fake"></span></div>
<style lang="less">
  @c: red;
</style>
`);
    const svelteBadRes = auditPlugin(badSvelte, { host: 'web', assets: installed });
    assert.equal(svelteBadRes.status, 'uncovered');
    assert.ok(svelteBadRes.gaps.some(g => g.includes('less')));
    assert.ok(svelteBadRes.findings.some(f => f.rule === 'unknown-kiln-class' && f.line === 4));
    assert.ok(svelteBadRes.findings.some(f => f.rule === 'native-dialog' && f.line === 2));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('JSX style={{ ... }} allows dynamic width/height/CSS vars and flags hardcoded layout/appearance keys', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-jsx-style-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    const okFile = path.join(tmpDir, 'Allowed.tsx');
    fs.writeFileSync(okFile, `export function Bar({ pct, token, isOpen, extra }) {
  return (
    <div className="kiln-admin">
      <div className="kiln-progress">
        <div
          className="kiln-progress__bar"
          style={{
            width: \`\${Math.max(0, pct)}%\`,
            height: 8,
            maxWidth: '100%',
            minWidth: 0,
            '--kiln-accent': token,
            '--custom-offset': '4px',
            display: isOpen ? 'block' : 'none',
          }}
        />
      </div>
      <div style={{ ...extra, width: 120 }} />
    </div>
  );
}
`);
    const okReport = auditPlugin(okFile, { host: 'web', assets: installed, strict: true });
    assert.equal(okReport.warnings.filter(w => w.rule === 'inline-layout-style').length, 0, JSON.stringify(okReport.warnings));
    assert.ok(okReport.manual.some(m => m.includes('spread')));

    const badFile = path.join(tmpDir, 'Blocked.tsx');
    fs.writeFileSync(badFile, `export function Bad() {
  return (
    <div className="kiln-admin">
      <div style={{ marginTop: 12, gap: '8px' }} />
      <div style={{ 'padding-left': 16 }} />
      <div style={{ display: 'flex' }} />
      <div style={{ fontSize: 14, borderRadius: 6, boxShadow: 'none', color: '#333' }} />
    </div>
  );
}
`);
    const badReport = auditPlugin(badFile, { host: 'web', assets: installed });
    const inlineWarns = badReport.warnings.filter(w => w.rule === 'inline-layout-style');
    assert.equal(inlineWarns.length, 4, JSON.stringify(inlineWarns));
    assert.deepEqual(inlineWarns.map(w => w.line), [4, 5, 6, 7]);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('tag-stack structural rules catch multi-layer nesting, self-bordered in card, multiple primary buttons, and missing kiln-admin root', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-tagstack-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    // 1. Multi-layer nesting, self-bordered inside card, multiple primary buttons, and string immunity
    const badHtml = path.join(tmpDir, 'structure.html');
    fs.writeFileSync(badHtml, `<div class="kiln-admin">
  <div class="kiln-card">
    <div class="kiln-card__body">
      <div class="wrapper">
        <div class="kiln-stack">
          <div class="kiln-table-wrap"></div>
        </div>
      </div>
    </div>
    <div class="kiln-notice">Bad notice in card</div>
    <div class="kiln-stat-grid"></div>
    <div class="kiln-code-block"></div>
    <div class="kiln-disclosure-group"></div>
    <div class="kiln-serp"></div>
  </div>
  <div class="kiln-card">
    <div class="kiln-card__body kiln-card__body--flush">
      <div><div class="kiln-table-wrap"></div></div>
    </div>
  </div>
  <div class="kiln-drawer__body">
    <div class="kiln-stack">
      <section class="kiln-card"></section>
    </div>
  </div>
  <div class="kiln-page-actions">
    <button type="button" class="kiln-btn kiln-btn--primary">A</button>
    <button type="button" class="kiln-btn kiln-btn--primary">B</button>
  </div>
  <div class="kiln-modal__foot">
    <button type="button" class="kiln-btn kiln-btn--primary">Save</button>
    <button type="button" class="kiln-btn kiln-btn--secondary">Cancel</button>
  </div>
  <script>
    const tpl = '<div class="kiln-card__body"><div class="kiln-table-wrap"></div></div>';
  </script>
  <template>
    <div class="kiln-card__body"><div class="kiln-filter-bar"></div></div>
  </template>
</div>
`);
    const report = auditPlugin(badHtml, { host: 'web', assets: installed });
    assert.equal(report.warnings.filter(w => w.rule === 'nested-card-padding').length, 1, 'Should catch 2-layer wrapper only, not flush/script/template');
    assert.equal(report.warnings.filter(w => w.rule === 'nested-drawer-card').length, 1, 'Should catch card nested deeper inside drawer__body');
    assert.equal(report.warnings.filter(w => w.rule === 'nested-self-bordered').length, 5, 'Should catch all 5 self-bordered block types inside card');
    assert.equal(report.warnings.filter(w => w.rule === 'multiple-primary-buttons').length, 1, 'Should catch 2 primary buttons in same action container only');

    // 2. Full HTML document missing kiln-admin root
    const noRoot = path.join(tmpDir, 'no-root.html');
    fs.writeFileSync(noRoot, `<!doctype html>
<html lang="en">
<body>
  <div class="kiln-shell">
    <div class="kiln-card">
      <button type="button" class="kiln-btn kiln-btn--primary">Go</button>
    </div>
  </div>
</body>
</html>
`);
    const noRootRes = auditPlugin(noRoot, { host: 'web', assets: installed });
    assert.ok(noRootRes.warnings.some(w => w.rule === 'missing-admin-root'));

    // 3. Partial HTML fragment without <body> must NOT warn missing-admin-root
    const fragment = path.join(tmpDir, 'partial.html');
    fs.writeFileSync(fragment, `<div class="kiln-card"><button type="button" class="kiln-btn kiln-btn--primary">Go</button></div>`);
    const fragRes = auditPlugin(fragment, { host: 'web', assets: installed });
    assert.ok(!fragRes.warnings.some(w => w.rule === 'missing-admin-root'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('strict, passed, and bilingual --lang en|zh work consistently across API and CLI', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-lang-strict-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    const warnOnlyFile = path.join(tmpDir, 'warn.html');
    fs.writeFileSync(warnOnlyFile, `<div class="kiln-admin">
  <div class="kiln-card">
    <div class="kiln-notice">Inside card</div>
  </div>
</div>`);

    // 1. Default language is 'en' when neither options.lang nor KILN_LANG is set
    const prevEnvLang = process.env.KILN_LANG;
    try {
      delete process.env.KILN_LANG;
      const defaultEn = auditPlugin(warnOnlyFile, { host: 'web', assets: installed, strict: false });
      assert.equal(defaultEn.lang, 'en');
      assert.match(defaultEn.warnings[0].message, /Self-bordered block/);
      assert.match(defaultEn.manual[0], /Runtime loading/);

      // 2. KILN_LANG=zh switches default to Chinese
      process.env.KILN_LANG = 'zh';
      const envZh = auditPlugin(warnOnlyFile, { host: 'web', assets: installed, strict: false });
      assert.equal(envZh.lang, 'zh');
      assert.match(envZh.warnings[0].message, /自成边框块/);
      assert.match(envZh.manual[0], /运行时加载/);

      // 3. Explicit options.lang overrides KILN_LANG
      const overrideEn = auditPlugin(warnOnlyFile, { host: 'web', assets: installed, strict: false, lang: 'en' });
      assert.equal(overrideEn.lang, 'en');
      assert.match(overrideEn.warnings[0].message, /Self-bordered block/);

      // 4. Invalid KILN_LANG falls back to 'en'
      process.env.KILN_LANG = 'de';
      const fallbackEn = auditPlugin(warnOnlyFile, { host: 'web', assets: installed, strict: false });
      assert.equal(fallbackEn.lang, 'en');

      // 5. CLI respects default en and KILN_LANG=zh
      delete process.env.KILN_LANG;
      const cliDefaultEn = spawnSync(
        process.execPath,
        [path.join(rootDir, 'scripts/audit-plugin.mjs'), warnOnlyFile, '--host', 'web', '--assets', installed, '--strict'],
        { encoding: 'utf8', env: { ...process.env } }
      );
      assert.equal(cliDefaultEn.status, 1, cliDefaultEn.stdout + cliDefaultEn.stderr);
      assert.match(cliDefaultEn.stdout, /Target /);
      assert.match(cliDefaultEn.stdout, /Warnings 1/);

      const cliEnvZh = spawnSync(
        process.execPath,
        [path.join(rootDir, 'scripts/audit-plugin.mjs'), warnOnlyFile, '--host', 'web', '--assets', installed, '--strict'],
        { encoding: 'utf8', env: { ...process.env, KILN_LANG: 'zh' } }
      );
      assert.equal(cliEnvZh.status, 1, cliEnvZh.stdout + cliEnvZh.stderr);
      assert.match(cliEnvZh.stdout, /目标 /);
      assert.match(cliEnvZh.stdout, /待复核 1/);

      // 6. MCP kiln_audit defaults to 'en' and respects KILN_LANG=zh when lang is omitted
      const mcpDefault = handleRpcMessage({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/call',
        params: { name: 'kiln_audit', arguments: { targets: [warnOnlyFile], host: 'web', assets: installed } },
      }, { kilnRoot: rootDir });
      assert.equal(JSON.parse(mcpDefault.result.content[0].text).lang, 'en');

      process.env.KILN_LANG = 'zh';
      const mcpEnvZh = handleRpcMessage({
        jsonrpc: '2.0',
        id: 2,
        method: 'tools/call',
        params: { name: 'kiln_audit', arguments: { targets: [warnOnlyFile], host: 'web', assets: installed } },
      }, { kilnRoot: rootDir });
      assert.equal(JSON.parse(mcpEnvZh.result.content[0].text).lang, 'zh');
    } finally {
      if (prevEnvLang === undefined) delete process.env.KILN_LANG;
      else process.env.KILN_LANG = prevEnvLang;
    }

    const nonStrict = auditPlugin(warnOnlyFile, { host: 'web', assets: installed, strict: false, lang: 'en' });
    assert.equal(nonStrict.status, 'review');
    assert.equal(nonStrict.strict, false);
    assert.equal(nonStrict.lang, 'en');
    assert.equal(nonStrict.passed, true);
    const finding = nonStrict.warnings[0];
    assert.equal(finding.rule, 'nested-self-bordered');
    assert.match(finding.message, /Self-bordered block/);
    assert.match(finding.hint, /Place self-bordered blocks/);
    assert.ok(finding.spec);
    assert.match(nonStrict.manual[0], /Runtime loading/);

    const strictEn = auditPlugin(warnOnlyFile, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(strictEn.status, 'review');
    assert.equal(strictEn.strict, true);
    assert.equal(strictEn.passed, false);

    // CLI --lang en --strict exits 1 with English output
    const cliEn = spawnSync(
      process.execPath,
      [path.join(rootDir, 'scripts/audit-plugin.mjs'), warnOnlyFile, '--host', 'web', '--assets', installed, '--strict', '--lang', 'en'],
      { encoding: 'utf8' }
    );
    assert.equal(cliEn.status, 1, cliEn.stdout + cliEn.stderr);
    assert.match(cliEn.stdout, /Target /);
    assert.match(cliEn.stdout, /Warnings 1/);
    assert.match(cliEn.stdout, /Fix:/);

    // CLI invalid --lang exits 2
    const cliBadLang = spawnSync(
      process.execPath,
      [path.join(rootDir, 'scripts/audit-plugin.mjs'), warnOnlyFile, '--host', 'web', '--assets', installed, '--lang', 'fr', '--json'],
      { encoding: 'utf8' }
    );
    assert.equal(cliBadLang.status, 2);
    const parsedBad = JSON.parse(cliBadLang.stdout);
    assert.equal(parsedBad.status, 'uncovered');
    assert.ok(parsedBad.gaps[0].includes('--lang'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('audit-policy requires template-lookup, verify-runtime, kiln-ui.d.ts, and eval-report.md in kit.json', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-kit-policy-'));
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(rootDir, 'dist/manifest.json'), 'utf8'));
    const requiredFiles = [
      'AGENTS.md', 'llms.txt', 'skills/kiln-ui/SKILL.md', 'skills/kiln-ui/references/check.md', 'skills/kiln-ui/references/update.md', 'bin/kiln-ui.mjs',
      'docs/ai/public.json', 'dist/manifest.json', 'docs/ai/registry.md',
      'docs/INTEGRATION.md', 'docs/SPEC.md', 'docs/ai/feedback.md', 'docs/ai/audit.md',
      'docs/ai/eval-report.md',
      'scripts/audit-policy.mjs', 'scripts/audit-plugin.mjs', 'scripts/init-project.mjs',
      'scripts/spec-lookup.mjs', 'scripts/mcp-server.mjs',
      'scripts/template-lookup.mjs', 'scripts/verify-runtime.mjs', 'scripts/inspect-runtime.mjs', 'types/kiln-ui.d.ts',
    ];
    fs.cpSync(path.join(rootDir, 'dist'), path.join(tmpDir, 'dist'), { recursive: true });
    const filesMap = {};
    for (const rel of requiredFiles) {
      if (rel === 'docs/ai/eval-report.md') continue;
      const src = path.join(rootDir, rel);
      const dest = path.join(tmpDir, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(src, dest);
      filesMap[rel] = digest(fs.readFileSync(dest));
    }
    fs.writeFileSync(path.join(tmpDir, 'kit.json'), JSON.stringify({
      version: manifest.version,
      buildId: manifest.buildId,
      files: filesMap,
    }));
    assert.throws(
      () => loadKilnRegistry(tmpDir, 'web', 'en'),
      /Offline kit manuals, audit rules, or manifest mismatch/
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('fixAuditFindings --fix repairs deterministic issues in place and reaches static-pass', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-autofix-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    const pagePath = path.join(tmpDir, 'page.html');
    const initial = `<!doctype html>
<html lang="en">
<head>
  <link rel="stylesheet" href="./docs.css">
  <script src="./suite-store.js"></script>
</head>
<body>
  <div class="kiln-admin">
    <div class="kiln-shell">
      <div class="kiln-card">
        <div class="kiln-card__body">
          <div class="wrapper">
            <div class="kiln-table-wrap"></div>
          </div>
          <div class="kiln-filter-bar"></div>
        </div>
      </div>
      <div class="kiln-drower">
        <span class="kiln-breakcrum">Home</span>
      </div>
      <div data-kiln-repeatr><template data-kiln-repeater-template></template></div>
      <button class="kiln-btnn">
        <svg class="kiln-icon" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#pluss"></use></svg>
        Add
      </button>
      <button type="submit" class="kiln-btn">
        <svg class="kiln-icon" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#downlaod"></use></svg>
        Save
      </button>
      <script src="./wp-sim.js"></script><span>Keep neighbor</span>
    </div>
  </div>
</body>
</html>
`;
    fs.writeFileSync(pagePath, initial, 'utf8');

    // 1. Dry-run preview must NOT modify disk
    const preview = fixAuditFindings(tmpDir, { host: 'web', assets: installed, strict: true, dryRun: true, lang: 'en' });
    assert.equal(fs.readFileSync(pagePath, 'utf8'), initial, 'dryRun must not write to disk');
    assert.equal(preview.fixes.applied, 0);
    assert.ok(preview.fixes.fixableCount >= 9, `Expected >=9 fixable edits, got ${preview.fixes.fixableCount}`);
    assert.ok(preview.fixes.edits.every(e => e.applied === false), 'All dryRun edits must have applied: false');
    assert.equal(preview.passed, false);

    // 2. CLI --fix --dry-run via bin/kiln-ui.mjs also keeps disk untouched and reports preview
    const cliPreview = spawnSync(
      process.execPath,
      [path.join(rootDir, 'bin/kiln-ui.mjs'), 'audit', tmpDir, '--host', 'web', '--assets', installed, '--strict', '--fix', '--dry-run', '--lang', 'en'],
      { encoding: 'utf8' }
    );
    assert.equal(cliPreview.status, 1);
    assert.match(cliPreview.stdout, /Auto-fix preview \(dry-run\)/);
    assert.equal(fs.readFileSync(pagePath, 'utf8'), initial, 'CLI --dry-run must not modify disk');

    // 3. --dry-run without --fix exits 2
    const cliDryOnly = spawnSync(
      process.execPath,
      [path.join(rootDir, 'bin/kiln-ui.mjs'), 'audit', tmpDir, '--host', 'web', '--assets', installed, '--dry-run', '--json'],
      { encoding: 'utf8' }
    );
    assert.equal(cliDryOnly.status, 2);

    // 4. Real --fix via CLI writes patches, preserves inline neighbor, and re-audits to static-pass
    const cliFix = spawnSync(
      process.execPath,
      [path.join(rootDir, 'bin/kiln-ui.mjs'), 'audit', tmpDir, '--host', 'web', '--assets', installed, '--strict', '--fix', '--json'],
      { encoding: 'utf8' }
    );
    assert.equal(cliFix.status, 0, cliFix.stdout + cliFix.stderr);
    const fixedReport = JSON.parse(cliFix.stdout);
    assert.equal(fixedReport.status, 'static-pass', JSON.stringify(fixedReport.findings));
    assert.equal(fixedReport.passed, true);
    assert.equal(fixedReport.fixes.applied, fixedReport.fixes.fixableCount);
    assert.ok(fixedReport.fixes.edits.every(e => e.applied === true));

    const after = fs.readFileSync(pagePath, 'utf8');
    assert.ok(!after.includes('docs.css'), 'Should remove docs.css link');
    assert.ok(!after.includes('suite-store.js'), 'Should remove suite-store.js script');
    assert.ok(!after.includes('wp-sim.js'), 'Should remove wp-sim.js script');
    assert.ok(after.includes('<span>Keep neighbor</span>'), 'Should preserve sibling tag on same line');
    assert.ok(after.includes('class="kiln-card__body kiln-card__body--flush"'), 'Should add flush modifier');
    assert.equal((after.match(/kiln-card__body--flush/g) || []).length, 1, 'Should deduplicate flush modifier');
    assert.ok(after.includes('class="kiln-drawer"'), 'Should fix dist=1 class typo');
    assert.ok(after.includes('class="kiln-breadcrumb"'), 'Should fix high-confidence dist=2 class typo');
    assert.ok(after.includes('data-kiln-repeater'), 'Should fix dist=1 attribute typo');
    assert.ok(after.includes('<button type="button" class="kiln-btn">'), 'Should add type=button and fix class on same tag');
    assert.ok(after.includes('<button type="submit" class="kiln-btn">'), 'Should not overwrite type=submit');
    assert.ok(after.includes('#plus"'), 'Should fix dist=1 icon typo');
    assert.ok(after.includes('#download"'), 'Should fix high-confidence dist=2 icon typo');
    const cardBodyEdit = fixedReport.fixes.edits.find(e => e.rule === 'nested-card-padding');
    assert.equal(cardBodyEdit?.before, '<div class="kiln-card__body">');
    assert.equal(cardBodyEdit?.after, '<div class="kiln-card__body kiln-card__body--flush">');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('fixAuditFindings skips ambiguous, low-confidence, far-distance candidates and inline-body demo scripts', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-autofix-skip-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    const pagePath = path.join(tmpDir, 'ambiguous.html');
    const source = `<div class="kiln-admin">
  <div class="kiln-stat-x"></div>
  <div class="kiln-tag-x"></div>
  <div class="kiln-magic-box"></div>
  <div data-kiln-x="1"></div>
  <svg class="kiln-icon" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#lin"></use></svg>
  <svg class="kiln-icon" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#clos"></use></svg>
  <script src="./docs.js">console.log('keep');</script>
</div>
`;
    fs.writeFileSync(pagePath, source, 'utf8');

    const result = fixAuditFindings(tmpDir, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(result.fixes.applied, 0, JSON.stringify(result.fixes.edits));
    assert.equal(fs.readFileSync(pagePath, 'utf8'), source, 'Ambiguous file must remain untouched');
    const skippedReasons = result.fixes.skipped.map(s => `${s.rule}:${s.reason}`);
    assert.ok(skippedReasons.some(r => r.includes('kiln-stat-x') && r.includes('ambiguous')), JSON.stringify(skippedReasons));
    assert.ok(skippedReasons.some(r => r.includes('kiln-tag-x') && r.includes('low confidence')), JSON.stringify(skippedReasons));
    assert.ok(skippedReasons.some(r => r.includes('kiln-magic-box') && r.includes('too large')), JSON.stringify(skippedReasons));
    assert.ok(skippedReasons.some(r => r.includes('data-kiln-x')), JSON.stringify(skippedReasons));
    assert.ok(skippedReasons.some(r => r.includes('lin') && r.includes('ambiguous')), JSON.stringify(skippedReasons));
    assert.ok(skippedReasons.some(r => r.includes('clos') && r.includes('ambiguous')), JSON.stringify(skippedReasons));
    assert.ok(skippedReasons.some(r => r.includes('demo-dependency') && r.includes('inline body')), JSON.stringify(skippedReasons));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('MCP kiln_audit supports fixPreview: true as read-only dry-run patch preview', () => {
  const auditTool = MCP_TOOLS.find(t => t.name === 'kiln_audit');
  assert.ok(auditTool?.inputSchema?.properties?.fixPreview, 'kiln_audit schema must declare fixPreview');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-mcp-preview-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });
    const pagePath = path.join(tmpDir, 'index.html');
    const original = `<div class="kiln-admin">
  <button class="kiln-btn">Run</button>
  <svg class="kiln-icon" aria-hidden="true"><use href="./assets/kiln-ui/icons/kiln-ui.svg#lin"></use></svg>
</div>
`;
    fs.writeFileSync(pagePath, original, 'utf8');

    const rpc = handleRpcMessage({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: {
        name: 'kiln_audit',
        arguments: {
          targets: [tmpDir],
          host: 'web',
          assets: installed,
          strict: true,
          lang: 'en',
          fixPreview: true,
        },
      },
    }, { kilnRoot: rootDir });

    assert.equal(rpc.result.isError, false);
    const payload = JSON.parse(rpc.result.content[0].text);
    assert.equal(payload.strict, true);
    assert.equal(payload.passed, false);
    assert.ok(payload.fixPreview, 'Should include fixPreview object');
    assert.equal(payload.fixPreview.fixableCount, 1);
    assert.equal(payload.fixPreview.edits[0].rule, 'missing-button-type');
    assert.equal(payload.fixPreview.edits[0].applied, false);
    assert.equal(payload.fixPreview.skipped.length, 1);
    assert.equal(payload.fixPreview.skipped[0].rule, 'unknown-kiln-icon');
    assert.equal(fs.readFileSync(pagePath, 'utf8'), original, 'MCP fixPreview must never modify files');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('nested-self-bordered enforces kiln-serp rule on workbench.html without official exemption', () => {
  const workbenchPath = path.join(rootDir, 'docs/templates/workbench.html');
  const serpReport = auditPlugin(workbenchPath, fixture);
  const serpWarns = serpReport.warnings.filter(w => w.rule === 'nested-self-bordered' && w.message.includes('kiln-serp'));
  const hasSerpInCard = serpWarns.length > 0;
  // Regardless of whether workbench.html has already moved .kiln-serp out on this branch,
  // verify any synthetic .kiln-card > .kiln-serp is always flagged as nested-self-bordered.
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-serp-rule-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });
    const fakeWb = path.join(tmpDir, 'workbench.html');
    fs.writeFileSync(fakeWb, '<div class="kiln-admin"><section class="kiln-card"><div class="kiln-serp"></div></section></div>');
    const fakeReport = auditPlugin(fakeWb, { host: 'web', assets: installed });
    assert.ok(
      fakeReport.warnings.some(w => w.rule === 'nested-self-bordered' && w.message.includes('kiln-serp')),
      'kiln-serp inside .kiln-card must always be flagged'
    );
    if (hasSerpInCard) {
      assert.equal(serpReport.status, 'review', 'Unpatched workbench.html must no longer be exempted');
    } else {
      assert.equal(serpReport.status, 'static-pass', 'Patched workbench.html must pass with zero exemptions');
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('auditPlugin skips TS/class confirm signatures and flags invented BEM modifiers in JS strings', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-bench-fixes-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    const tsFile = path.join(tmpDir, 'service.ts');
    fs.writeFileSync(tsFile, [
      'interface DialogApi {',
      '  confirm(opts: { title: string }): Promise<boolean>;',
      '  alert(msg: string): void;',
      '}',
      'class Helper {',
      '  prompt(label: string) {',
      '    return label;',
      '  }',
      '}',
      'export function run() {',
      '  const map = {',
      "    valid: 'kiln-status--info',",
      "    internal: 'kiln-toast--success',",
      "    bad: 'kiln-status--primary',",
      '  };',
      "  const dyn = `kiln-status--primary-${map.valid}`;",
      "  const cls = 'kiln-status--' + map.valid;",
      "  return [map, dyn, cls, new Helper()];",
      '}',
      '',
    ].join('\n'));

    const res = auditPlugin(tsFile, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(res.errors.filter(e => e.rule === 'native-dialog').length, 0, 'Method signatures must not trigger native-dialog');
    const modErrors = res.errors.filter(e => e.rule === 'unknown-kiln-class');
    assert.equal(modErrors.length, 1, 'Should catch kiln-status--primary once without flagging valid/internal/dynamic tokens');
    assert.equal(modErrors[0].line, 14);
    assert.ok(modErrors[0].message.includes('.kiln-status--primary'));
    assert.ok(Array.isArray(modErrors[0].suggestions) && modErrors[0].suggestions.length > 0);

    // Real runtime confirm() call must still be caught
    const badCallFile = path.join(tmpDir, 'bad.ts');
    fs.writeFileSync(badCallFile, "confirm('Delete?');\n");
    const badRes = auditPlugin(badCallFile, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(badRes.errors.filter(e => e.rule === 'native-dialog').length, 1);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('auditPlugin skips .d.ts files (marking installed ones as library asset)', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-dts-skip-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });
    fs.mkdirSync(path.join(installed, 'types'), { recursive: true });
    fs.writeFileSync(
      path.join(installed, 'types/kiln-ui.d.ts'),
      "export interface KilnApi { confirm(msg: string): void; className: 'kiln-not-real'; }\n"
    );
    fs.mkdirSync(path.join(tmpDir, 'types'), { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'types/app.d.ts'),
      "declare global { function alert(msg: string): void; }\nexport {};\n"
    );
    fs.writeFileSync(
      path.join(tmpDir, 'index.html'),
      '<div class="kiln-admin"><div class="kiln-shell"></div></div>\n'
    );

    const report = auditPlugin(tmpDir, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(report.status, 'static-pass', JSON.stringify(report));
    assert.equal(report.gaps.length, 0);
    assert.deepEqual(report.scanned, ['index.html']);
    const libSkip = report.skipped.find(s => s.file === 'assets/kiln-ui/types/kiln-ui.d.ts');
    assert.equal(libSkip?.reason, 'library asset');
    const bizSkip = report.skipped.find(s => s.file === 'types/app.d.ts');
    assert.equal(bizSkip?.reason, 'type declaration');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('auditPlugin checks static kiln-* classes in JSX className, Vue :class, Svelte class:, and classList.*', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-dyn-classes-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    // 1. React JSX className={...}
    const tsxPath = path.join(tmpDir, 'Orders.tsx');
    fs.writeFileSync(tsxPath, `export function Orders({ bad, status, mod, suffix }: any) {
  return (
    <div className="kiln-admin">
      <button type="button" className={clsx('kiln-btn', bad && 'kiln-bttn', { 'kiln-badge--err': bad })}>A</button>
      <div className={status === 'kiln-ignore' ? 'kiln-card' : 'kiln-card__heeder'} />
      <div className={['kiln-btn', 'kiln-drower'].join(' ')} />
      <div className={clsx('kiln-toast--success')} />
      <div className={bad ? 'kiln-bttn' : 'kiln-bttn'} />
      <div className={\`kiln-badge--\${status} kiln-btn\${mod}\`} />
      <div className={'kiln-foo--' + mod} />
      <div className={'kiln-bar_' + mod} />
      <div className={'kiln-card' + suffix} />
      <div className={clsx('--kiln-primary', 'assets/kiln-ui/css/kiln-ui.min.css')} />
    </div>
  );
}
`);
    const tsxReport = auditPlugin(tsxPath, { host: 'web', assets: installed, strict: true, lang: 'en' });
    const tsxUnknown = tsxReport.errors.filter(e => e.rule === 'unknown-kiln-class');
    assert.deepEqual(
      tsxUnknown.map(e => [e.line, /"\.(kiln-[^"]+)"/.exec(e.message)?.[1]]),
      [
        [4, 'kiln-bttn'],
        [4, 'kiln-badge--err'],
        [5, 'kiln-card__heeder'],
        [6, 'kiln-drower'],
        [8, 'kiln-bttn'],
      ],
      JSON.stringify(tsxUnknown)
    );
    assert.ok(tsxUnknown.every(e => Array.isArray(e.suggestions) && e.suggestions.length > 0));
    const tsxInternal = tsxReport.errors.filter(e => e.rule === 'internal-kiln-class');
    assert.equal(tsxInternal.length, 1);
    assert.equal(tsxInternal[0].line, 7);

    // 2. Host mismatch & WP-only hint inside dynamic bindings
    const hostTsx = path.join(tmpDir, 'HostCheck.tsx');
    fs.writeFileSync(hostTsx, `export const H = ({ ok }: any) => (
  <div className={clsx(ok ? 'kiln-app' : 'kiln-standalone', 'kiln-admin--fullbleed')} />
);
`);
    const wpHostRes = auditPlugin(hostTsx, { host: 'wp', assets: installed, lang: 'en' });
    assert.equal(wpHostRes.errors.filter(e => e.rule === 'host-mismatch').length, 2);
    const webHostRes = auditPlugin(hostTsx, { host: 'web', assets: installed, lang: 'en' });
    const wpOnlyErr = webHostRes.errors.find(e => e.message.includes('.kiln-admin--fullbleed'));
    assert.ok(wpOnlyErr?.hint?.includes('WordPress-only'));

    // 3. Vue :class / v-bind:class
    const vuePath = path.join(tmpDir, 'Products.vue');
    fs.writeFileSync(vuePath, `<template>
  <div class="kiln-admin">
    <span :class="{ 'kiln-badge--err': bad, 'kiln-btn--sm': small }">A</span>
    <button type="button" v-bind:class="['kiln-btn', ok ? 'kiln-bttn' : 'kiln-btn--primary']">B</button>
    <div :class="{ 'kiln-toast--success': ok }">C</div>
  </div>
</template>
<script setup>
const bad = true;
const small = false;
const ok = true;
</script>
`);
    const vueReport = auditPlugin(vuePath, { host: 'web', assets: installed, strict: true, lang: 'en' });
    const vueUnknown = vueReport.errors.filter(e => e.rule === 'unknown-kiln-class');
    assert.deepEqual(
      vueUnknown.map(e => [e.line, /"\.(kiln-[^"]+)"/.exec(e.message)?.[1]]),
      [
        [3, 'kiln-badge--err'],
        [4, 'kiln-bttn'],
      ],
      JSON.stringify(vueUnknown)
    );
    assert.ok(vueUnknown.every(e => Array.isArray(e.suggestions) && e.suggestions.length > 0));
    assert.equal(vueReport.errors.filter(e => e.rule === 'internal-kiln-class' && e.line === 5).length, 1);
    assert.ok(vueReport.manual.some(m => m.includes(':class')), 'Vue :class manual note should remain');

    // 4. Svelte class:kiln-* directive
    const sveltePath = path.join(tmpDir, 'Settings.svelte');
    fs.writeFileSync(sveltePath, `<script>
  let ok = true;
</script>
<div class="kiln-admin">
  <div class:kiln-btn--primary={ok} class:kiln-card__heeder={ok} class:kiln-toast--success={ok}>S</div>
</div>
`);
    const svelteReport = auditPlugin(sveltePath, { host: 'web', assets: installed, strict: true, lang: 'en' });
    const svelteUnknown = svelteReport.errors.filter(e => e.rule === 'unknown-kiln-class');
    assert.equal(svelteUnknown.length, 1);
    assert.equal(svelteUnknown[0].line, 5);
    assert.ok(svelteUnknown[0].message.includes('.kiln-card__heeder'));
    assert.ok(svelteUnknown[0].suggestions.length > 0);
    assert.equal(svelteReport.errors.filter(e => e.rule === 'internal-kiln-class' && e.line === 5).length, 1);

    // 5. Native JS classList.(add|remove|toggle|contains) — internal allowed, typos caught, strings ignored
    const jsPath = path.join(tmpDir, 'dom.js');
    fs.writeFileSync(jsPath, `export function update(el, flag, mod) {
  el.classList.add('kiln-toast--success');
  el.classList.add('kiln-bttn');
  el.classList.toggle('kiln-card__heeder', flag);
  el.classList.remove('kiln-badge--err');
  el?.classList?.contains('kiln-drower');
  el.classList.add('kiln-foo--' + mod, \`kiln-bar_\${mod}\`, '--kiln-primary');
  const sample = "el.classList.add('kiln-fake-in-string')";
  return sample;
}
`);
    const jsReport = auditPlugin(jsPath, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(jsReport.errors.filter(e => e.rule === 'internal-kiln-class').length, 0, 'classList.add internal class must be allowed');
    const jsUnknown = jsReport.errors.filter(e => e.rule === 'unknown-kiln-class');
    assert.deepEqual(
      jsUnknown.map(e => [e.line, /"\.(kiln-[^"]+)"/.exec(e.message)?.[1]]),
      [
        [3, 'kiln-bttn'],
        [4, 'kiln-card__heeder'],
        [5, 'kiln-badge--err'],
        [6, 'kiln-drower'],
      ],
      JSON.stringify(jsUnknown)
    );
    assert.ok(jsUnknown.every(e => Array.isArray(e.suggestions) && e.suggestions.length > 0));

    // 6. Zero false positives on docs/examples modern framework files & web.php
    const examplesReport = auditPlugin(
      [
        path.join(rootDir, 'docs/examples/react-orders.tsx'),
        path.join(rootDir, 'docs/examples/vue-products.vue'),
        path.join(rootDir, 'docs/examples/svelte-settings.svelte'),
        path.join(rootDir, 'docs/examples/web.php'),
        path.join(rootDir, 'docs/examples/orders.js'),
        path.join(rootDir, 'docs/examples/log-settings.js'),
      ],
      { host: 'web', assets: path.join(rootDir, 'dist'), strict: true, lang: 'en' }
    );
    assert.equal(examplesReport.status, 'static-pass', JSON.stringify(examplesReport.findings));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('CLI scripts execute normally when invoked via symlinked paths (e.g. macOS /tmp)', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-symlink-cli-'));
  try {
    const linkDir = path.join(tmpDir, 'scripts-link');
    fs.symlinkSync(path.join(rootDir, 'scripts'), linkDir, 'dir');

    for (const [script, expectedRe] of [
      ['init-project.mjs', /init-project|Usage/i],
      ['audit-plugin.mjs', /audit-plugin|Usage/i],
      ['verify-runtime.mjs', /verify-runtime|Usage/i],
    ]) {
      const res = spawnSync(process.execPath, [path.join(linkDir, script), '--help'], { encoding: 'utf8' });
      const combined = `${res.stdout}${res.stderr}`;
      assert.ok(combined.trim().length > 0, `${script} produced empty output via symlink`);
      assert.match(combined, expectedRe);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('audit flags bare ul.kiln-card-list > li and dl.kiln-kv > dt/dd in markup and script strings without false positives', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-bare-struct-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    const badMarkup = path.join(tmpDir, 'bad-markup.html');
    fs.writeFileSync(badMarkup, `<div class="kiln-admin">
  <div class="kiln-card">
    <ul class="kiln-card-list">
      <li>Bare item 1</li>
      <li>Bare item 2</li>
    </ul>
    <div class="kiln-card__body">
      <dl class="kiln-kv kiln-kv--stacked">
        <dt>Host</dt><dd>example.com</dd>
      </dl>
    </div>
  </div>
</div>
`);
    const markupReport = auditPlugin(badMarkup, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(markupReport.passed, false);
    assert.equal(markupReport.warnings.filter(w => w.rule === 'bare-card-list-item').length, 1);
    assert.equal(markupReport.warnings.filter(w => w.rule === 'bare-kv-item').length, 1);

    const badScript = path.join(tmpDir, 'bad-script.html');
    fs.writeFileSync(badScript, `<div class="kiln-admin">
  <div id="out"></div>
  <script>
    const html = '<ul class="kiln-card-list">' + '<li>Notice</li></ul>' +
      '<dl class="kiln-kv kiln-kv--stacked"><dt>OS</dt><dd>Linux</dd></dl>';
    document.getElementById('out').innerHTML = html;
  </script>
</div>
`);
    const scriptReport = auditPlugin(badScript, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(scriptReport.passed, false);
    assert.equal(scriptReport.warnings.filter(w => w.rule === 'bare-card-list-item').length, 1);
    assert.equal(scriptReport.warnings.filter(w => w.rule === 'bare-kv-item').length, 1);

    const goodFile = path.join(tmpDir, 'good.html');
    fs.writeFileSync(goodFile, `<div class="kiln-admin">
  <div class="kiln-card">
    <ul class="kiln-card-list">
      <li class="kiln-card-list__row"><div class="kiln-card-list__body">Valid row</div></li>
    </ul>
    <ul class="kiln-card-list"></ul>
    <div class="kiln-card__body">
      <dl class="kiln-kv kiln-kv--stacked">
        <div class="kiln-kv__row"><dt>Host</dt><dd>example.com</dd></div>
      </dl>
    </div>
  </div>
  <script>
    const valid = '<ul class="kiln-card-list"><li class="kiln-card-list__row">ok</li></ul>' +
      '<dl class="kiln-kv"><div class="kiln-kv__row"><dt>A</dt><dd>B</dd></div></dl>';
  </script>
</div>
`);
    const goodReport = auditPlugin(goodFile, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(goodReport.warnings.filter(w => w.rule === 'bare-card-list-item' || w.rule === 'bare-kv-item').length, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('audit --expect accepts absolute and ./relative paths and still flags missing files', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-expect-abs-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });
    const entry = path.join(tmpDir, 'index.html');
    fs.writeFileSync(entry, `<div class="kiln-admin"><div class="kiln-card"><div class="kiln-card__body">ok</div></div></div>`);

    const absReport = auditPlugin(tmpDir, { host: 'web', assets: installed, expect: [entry], strict: true, lang: 'en' });
    assert.equal(absReport.status, 'static-pass', JSON.stringify(absReport.gaps));

    const dotRelReport = auditPlugin(tmpDir, { host: 'web', assets: installed, expect: ['./index.html'], strict: true, lang: 'en' });
    assert.equal(dotRelReport.status, 'static-pass', JSON.stringify(dotRelReport.gaps));

    const cliAbs = spawnSync(
      process.execPath,
      [path.join(rootDir, 'scripts/audit-plugin.mjs'), tmpDir, '--host', 'web', '--assets', installed, '--expect', entry, '--strict', '--lang', 'en'],
      { encoding: 'utf8' }
    );
    assert.equal(cliAbs.status, 0, cliAbs.stdout + cliAbs.stderr);

    const missingAbs = path.join(tmpDir, 'missing.html');
    const cliMissing = spawnSync(
      process.execPath,
      [path.join(rootDir, 'scripts/audit-plugin.mjs'), tmpDir, '--host', 'web', '--assets', installed, '--expect', missingAbs, '--strict', '--lang', 'en'],
      { encoding: 'utf8' }
    );
    assert.equal(cliMissing.status, 2);
    assert.match(cliMissing.stdout + cliMissing.stderr, /Expected file not covered/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('initProject --check detects nested static/vendor/kiln duplicates while skipping root vendor/', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-vendor-dup-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    const nestedDup = path.join(tmpDir, 'static/vendor/kiln');
    const rootVendorPkg = path.join(tmpDir, 'vendor/some-pkg/kiln');
    fs.cpSync(fixture.assets, installed, { recursive: true });
    fs.cpSync(fixture.assets, nestedDup, { recursive: true });
    fs.cpSync(fixture.assets, rootVendorPkg, { recursive: true });

    const diag = initProject(tmpDir, { host: 'web', check: true });
    assert.equal(diag.duplicateAssets, true, JSON.stringify(diag));
    assert.deepEqual(diag.detectedAssetDirs.sort(), ['assets/kiln-ui', 'static/vendor/kiln']);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('audit catches unknown is-* on kiln tags, segmented/notice wiring defects, div.kiln-card-list bare rows, and entry demo image', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-v231-audit-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });
    const badFile = path.join(tmpDir, 'bad.html');
    fs.writeFileSync(badFile, `<div class="kiln-admin">
  <div class="custom-app-tab is-custom-state">Plain non-kiln ignored</div>
  <div class="kiln-segmented" role="group" aria-label="View">
    <button type="button" class="kiln-segmented__item is-actve">Bad state</button>
    <button type="button">Bare item</button>
  </div>
  <div class="kiln-notice kiln-notice--info">
    <strong class="kiln-notice__title">Bare title</strong>
    <button type="button" class="kiln-notice__dismiss" aria-label="Close">x</button>
  </div>
  <div class="kiln-card">
    <div class="kiln-card-list"><div>Bare div row</div></div>
  </div>
  <div class="kiln-entry__art" aria-hidden="true"><img src="../assets/entry-console-art.jpg" alt=""></div>
</div>
`);
    const report = auditPlugin(badFile, { host: 'web', assets: installed, strict: true, lang: 'en' });
    const rules = new Set(report.findings.map(f => f.rule));
    assert.ok(rules.has('unknown-state-class'), JSON.stringify(report.findings));
    assert.equal(report.warnings.filter(w => w.rule === 'unknown-state-class').length, 1, 'Plain non-kiln tag must not trigger unknown-state-class');
    assert.ok(rules.has('segmented-missing-attr'));
    assert.ok(rules.has('segmented-bare-item'));
    assert.ok(rules.has('notice-bare-content'));
    assert.ok(rules.has('notice-dismiss-missing-attr'));
    assert.ok(rules.has('bare-card-list-item'));
    assert.ok(report.errors.some(e => e.rule === 'demo-dependency'), 'entry-console-art.jpg must trigger demo-dependency error');

    const goodFile = path.join(tmpDir, 'good.html');
    fs.writeFileSync(goodFile, `<div class="kiln-admin">
  <div class="kiln-segmented" data-kiln-segmented role="group" aria-label="View">
    <button type="button" class="kiln-segmented__item is-active" aria-pressed="true">All</button>
    <button type="button" class="kiln-segmented__item" aria-pressed="false">Open</button>
  </div>
  <div class="kiln-notice kiln-notice--info">
    <div class="kiln-notice__content"><strong class="kiln-notice__title">Wrapped title</strong></div>
    <button type="button" class="kiln-notice__dismiss" data-kiln-notice-dismiss aria-label="Close">x</button>
  </div>
  <div class="kiln-card">
    <div class="kiln-card-list"><div class="kiln-card-list__row">Valid div row</div></div>
  </div>
</div>
`);
    const goodReport = auditPlugin(goodFile, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(goodReport.status, 'static-pass', JSON.stringify(goodReport.findings));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('audit catches utility-css-drift, bare-native-control, and inline-svg-icon without false positives', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-antidrift-audit-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    const badFile = path.join(tmpDir, 'bad.html');
    fs.writeFileSync(badFile, `<div class="kiln-admin">
  <div class="flex items-center gap-4 p-4 bg-white rounded-lg">Tailwind card</div>
  <div class="md:grid-cols-2">Prefixed utility</div>
  <div class="form-control">Bootstrap utility</div>
  <button type="button">Bare button</button>
  <table><tr><td>Bare table</td></tr></table>
  <select aria-label="Pick"><option>A</option></select>
  <textarea aria-label="Note"></textarea>
  <input type="text" aria-label="Name">
  <svg width="20" height="20" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>
</div>
`);
    const badReport = auditPlugin(badFile, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(badReport.warnings.filter(w => w.rule === 'utility-css-drift').length, 3, JSON.stringify(badReport.warnings));
    assert.equal(badReport.warnings.filter(w => w.rule === 'bare-native-control').length, 5, JSON.stringify(badReport.warnings));
    assert.equal(badReport.warnings.filter(w => w.rule === 'inline-svg-icon').length, 1, JSON.stringify(badReport.warnings));

    const badJsx = path.join(tmpDir, 'bad.tsx');
    fs.writeFileSync(badJsx, `export function Demo() {
  return <div className={\`flex items-center p-4 bg-white\`}>JSX drift</div>;
}
`);
    const jsxReport = auditPlugin(badJsx, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.ok(jsxReport.warnings.some(w => w.rule === 'utility-css-drift'), JSON.stringify(jsxReport.warnings));

    const goodFile = path.join(tmpDir, 'good.html');
    fs.writeFileSync(goodFile, `<div class="kiln-admin">
  <div class="truncate">Single non-utility token</div>
  <div class="border">Single weak token</div>
  <div class="flex">Standalone flex</div>
  <button type="button" class="kiln-btn">OK</button>
  <input type="hidden" name="nonce" value="abc">
  <input type="checkbox" aria-label="Check">
  <input type="radio" name="r" aria-label="Radio">
  <input type="file" aria-label="Upload">
  <label class="kiln-checkbox"><input type="checkbox">Option</label>
  <div class="kiln-segmented" data-kiln-segmented>
    <button type="button" class="kiln-segmented__item is-active">All</button>
  </div>
  <table class="kiln-table" data-kiln-table="adaptive"><tbody><tr><td>Row</td></tr></tbody></table>
  <select class="kiln-select" aria-label="Sort"><option>New</option></select>
  <textarea class="kiln-textarea" aria-label="Desc"></textarea>
  <input type="text" class="kiln-input" aria-label="Title">
  <svg class="kiln-icon" aria-hidden="true"><use href="assets/kiln-ui/icons/kiln-ui.svg#plus"></use></svg>
  <svg viewBox="0 0 300 120" width="100%" aria-hidden="true"><path d="M10 10H290V110H10Z"/></svg>
</div>
`);
    const goodReport = auditPlugin(goodFile, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(goodReport.status, 'static-pass', JSON.stringify(goodReport.findings));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('auditPlugin flags empty-with-stepper in the same card without false positives on sibling cards or filtered empty', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-empty-stepper-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    const badFile = path.join(tmpDir, 'bad.html');
    fs.writeFileSync(badFile, `<div class="kiln-admin">
  <section class="kiln-card">
    <div class="kiln-card__body kiln-stack">
      <div class="kiln-empty">
        <div class="kiln-empty__title">No tasks</div>
      </div>
      <hr class="kiln-divider">
      <ol class="kiln-stepper">
        <li class="kiln-stepper__step is-active"><span class="kiln-stepper__badge">1</span><span class="kiln-stepper__label">Start</span></li>
      </ol>
    </div>
  </section>
</div>
`);
    const badReport = auditPlugin(badFile, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.ok(
      badReport.warnings.some(w => w.rule === 'empty-with-stepper'),
      JSON.stringify(badReport.warnings)
    );

    const okFile = path.join(tmpDir, 'ok.html');
    fs.writeFileSync(okFile, `<div class="kiln-admin">
  <section class="kiln-card">
    <div class="kiln-card__body">
      <ol class="kiln-stepper">
        <li class="kiln-stepper__step is-active"><span class="kiln-stepper__badge">1</span><span class="kiln-stepper__label">Start</span></li>
      </ol>
    </div>
  </section>
  <section class="kiln-card">
    <div class="kiln-filter-bar"><input type="search" class="kiln-input" aria-label="Search"></div>
    <div class="kiln-card__body">
      <div class="kiln-empty"><div class="kiln-empty__title">No matching items</div></div>
    </div>
  </section>
</div>
`);
    const okReport = auditPlugin(okFile, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(okReport.status, 'static-pass', JSON.stringify(okReport.findings));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('auditPlugin catches missing-date-picker-input, missing-date-range-inputs, tree-missing-attr, and tree-bare-item without false positives', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-dp-tree-audit-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    const badHtml = path.join(tmpDir, 'bad.html');
    fs.writeFileSync(badHtml, `<div class="kiln-admin">
  <div class="kiln-date-picker" data-kiln-date-picker>
    <input type="hidden" name="valid_date" value="2027-01-10">
  </div>
  <div class="kiln-date-picker" data-kiln-date-picker data-kiln-time="true"></div>
  <div class="kiln-date-picker" data-kiln-date-picker>
    <button type="button" class="kiln-date-picker__trigger">Manual trigger</button>
  </div>
  <div class="kiln-date-range" data-kiln-date-range>
    <input type="hidden" name="ok_start" data-kiln-date-start>
    <input type="hidden" name="ok_end" data-kiln-date-end>
  </div>
  <div class="kiln-date-range" data-kiln-date-range>
    <input type="hidden" name="only_start" data-kiln-date-start>
  </div>
  <ul class="kiln-tree kiln-tree--bordered" data-kiln-tree-checkable role="tree" aria-label="Broken tree">
    <li>Bare root node</li>
  </ul>
  <ul class="kiln-tree" data-kiln-tree role="tree" aria-label="Nested bare tree">
    <li class="kiln-tree__item" role="treeitem" aria-expanded="true">
      <div class="kiln-tree__row"><span class="kiln-tree__label">Parent</span></div>
      <ul class="kiln-tree__group" role="group">
        <li>Bare child node</li>
      </ul>
    </li>
  </ul>
  <script>
    const tpl = '<ul class="kiln-tree" data-kiln-tree><li>Script bare item</li></ul>';
  </script>
</div>
`);
    const badReport = auditPlugin(badHtml, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(badReport.errors.filter(e => e.rule === 'missing-date-picker-input').length, 2, JSON.stringify(badReport.errors));
    assert.equal(badReport.errors.filter(e => e.rule === 'missing-date-range-inputs').length, 1, JSON.stringify(badReport.errors));
    assert.equal(badReport.errors.filter(e => e.rule === 'internal-kiln-class').length, 1, JSON.stringify(badReport.errors));
    assert.equal(badReport.warnings.filter(w => w.rule === 'tree-missing-attr').length, 1, JSON.stringify(badReport.warnings));
    assert.equal(badReport.warnings.filter(w => w.rule === 'tree-bare-item').length, 3, JSON.stringify(badReport.warnings));
    for (const rule of ['missing-date-picker-input', 'missing-date-range-inputs', 'tree-missing-attr', 'tree-bare-item']) {
      const hit = badReport.findings.find(f => f.rule === rule);
      assert.ok(hit && hit.hint && hit.spec, `Missing hint/spec for ${rule}: ${JSON.stringify(hit)}`);
    }

    const badZhReport = auditPlugin(badHtml, { host: 'web', assets: installed, strict: true, lang: 'zh' });
    for (const rule of ['missing-date-picker-input', 'missing-date-range-inputs', 'tree-missing-attr', 'tree-bare-item']) {
      const hit = badZhReport.findings.find(f => f.rule === rule);
      assert.ok(hit && /[\u4e00-\u9fff]/.test(hit.message) && /[\u4e00-\u9fff]/.test(hit.hint), `Expected ZH message/hint for ${rule}`);
    }

    const badJsx = path.join(tmpDir, 'bad.tsx');
    fs.writeFileSync(badJsx, `export function BrokenPickers() {
  return (
    <div className="kiln-admin">
      <div className="kiln-date-picker" data-kiln-date-picker />
      <div className="kiln-date-range" data-kiln-date-range />
    </div>
  );
}
`);
    const badJsxReport = auditPlugin(badJsx, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(badJsxReport.errors.filter(e => e.rule === 'missing-date-picker-input').length, 1, JSON.stringify(badJsxReport.errors));
    assert.equal(badJsxReport.errors.filter(e => e.rule === 'missing-date-range-inputs').length, 1, JSON.stringify(badJsxReport.errors));

    const goodHtml = path.join(tmpDir, 'good.html');
    fs.writeFileSync(goodHtml, `<div class="kiln-admin">
  <div class="kiln-date-picker" data-kiln-date-picker data-kiln-time="true" data-kiln-minute-step="5" aria-label="Publish at">
    <input type="hidden" name="publish_at" value="2027-01-15T09:00">
  </div>
  <div class="kiln-date-picker" data-kiln-date-picker aria-label="Start date">
    <input type="date" name="start_date" value="2027-01-15">
  </div>
  <div class="kiln-date-picker" data-kiln-date-picker aria-label="Window">
    <input type="datetime-local" name="window_at" value="2027-01-15T10:30">
  </div>
  <div class="kiln-date-picker" data-kiln-date-picker aria-label="Fallback text">
    <input type="text" name="text_date" value="2027-01-15">
  </div>
  <div class="kiln-date-range" data-kiln-date-range aria-label="Report period">
    <input type="date" name="from" data-kiln-date-start>
    <input type="date" name="to" data-kiln-date-end>
  </div>
  <ul class="kiln-tree kiln-tree--bordered kiln-tree--lined" data-kiln-tree data-kiln-tree-checkable role="tree" aria-label="Permissions">
    <li class="kiln-tree__item" role="treeitem" aria-expanded="true" data-value="orders">
      <div class="kiln-tree__row">
        <button type="button" class="kiln-tree__toggle" aria-label="Toggle">
          <svg class="kiln-icon" aria-hidden="true"><use href="assets/kiln-ui/icons/kiln-ui.svg#chevron-right"></use></svg>
        </button>
        <input type="checkbox" class="kiln-checkbox kiln-tree__check" name="perms[]" value="orders" aria-label="Orders">
        <span class="kiln-tree__label">Orders</span>
        <span class="kiln-tree__meta">1 item</span>
      </div>
      <ul class="kiln-tree__group" role="group">
        <li class="kiln-tree__item" role="treeitem" data-value="orders.read">
          <div class="kiln-tree__row">
            <span class="kiln-tree__spacer" aria-hidden="true"></span>
            <input type="checkbox" class="kiln-checkbox kiln-tree__check" name="perms[]" value="orders.read" aria-label="View orders" checked>
            <span class="kiln-tree__label">View orders</span>
          </div>
        </li>
      </ul>
    </li>
  </ul>
  <ul class="kiln-tree" data-kiln-tree role="tree" aria-label="Empty tree"></ul>
</div>
`);
    const goodHtmlReport = auditPlugin(goodHtml, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(goodHtmlReport.status, 'static-pass', JSON.stringify(goodHtmlReport.findings));

    const goodFrameworkDir = path.join(tmpDir, 'fw');
    fs.mkdirSync(goodFrameworkDir, { recursive: true });
    fs.writeFileSync(path.join(goodFrameworkDir, 'PickerWrap.tsx'), `export function PickerWrap({ children }: { children: any }) {
  return (
    <div className="kiln-admin">
      <div className="kiln-date-picker" data-kiln-date-picker>{children}</div>
      <div className="kiln-date-range" data-kiln-date-range>{children}</div>
    </div>
  );
}
`);
    fs.writeFileSync(path.join(goodFrameworkDir, 'SlotPicker.vue'), `<template>
  <div class="kiln-admin">
    <div class="kiln-date-picker" data-kiln-date-picker><slot /></div>
  </div>
</template>
`);
    fs.writeFileSync(path.join(goodFrameworkDir, 'php-loop.php'), `<div class="kiln-admin">
  <?php foreach ($rows as $row): ?>
    <div class="kiln-date-picker" data-kiln-date-picker><?php echo $row['input_html']; ?></div>
  <?php endforeach; ?>
</div>
`);
    const fwReport = auditPlugin(goodFrameworkDir, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(fwReport.status, 'static-pass', JSON.stringify(fwReport.findings));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('nested-self-bordered allows .kiln-stat-grid--grouped inside .kiln-card while flagging plain .kiln-stat-grid', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-grouped-stat-grid-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    const groupedHtml = path.join(tmpDir, 'grouped.html');
    fs.writeFileSync(groupedHtml, `<div class="kiln-admin">
  <section class="kiln-card">
    <dl class="kiln-stat-grid kiln-stat-grid--grouped">
      <div class="kiln-stat">
        <dt class="kiln-stat__label">Gross Sales</dt>
        <dd class="kiln-stat__value kiln-num">$12,480</dd>
      </div>
      <div class="kiln-stat">
        <dt class="kiln-stat__label">Paid Orders</dt>
        <dd class="kiln-stat__value kiln-num">184</dd>
      </div>
    </dl>
  </section>
</div>
`);
    const groupedReport = auditPlugin(groupedHtml, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(groupedReport.status, 'static-pass', JSON.stringify(groupedReport.findings));
    assert.equal(
      groupedReport.warnings.filter(w => w.rule === 'nested-self-bordered').length,
      0,
      'kiln-stat-grid--grouped inside .kiln-card must not trigger nested-self-bordered',
    );

    const plainHtml = path.join(tmpDir, 'plain.html');
    fs.writeFileSync(plainHtml, `<div class="kiln-admin">
  <section class="kiln-card">
    <div class="kiln-stat-grid">
      <div class="kiln-stat">
        <div class="kiln-stat__label">Gross Sales</div>
        <div class="kiln-stat__value kiln-num">$12,480</div>
      </div>
    </div>
  </section>
</div>
`);
    const plainReport = auditPlugin(plainHtml, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(
      plainReport.warnings.filter(w => w.rule === 'nested-self-bordered').length,
      1,
      'Plain .kiln-stat-grid inside .kiln-card must still trigger nested-self-bordered',
    );
    assert.equal(plainReport.status, 'review');

    const paddedBodyHtml = path.join(tmpDir, 'padded-body.html');
    fs.writeFileSync(paddedBodyHtml, `<div class="kiln-admin">
  <section class="kiln-card">
    <div class="kiln-card__body">
      <dl class="kiln-stat-grid kiln-stat-grid--grouped">
        <div class="kiln-stat">
          <dt class="kiln-stat__label">Gross Sales</dt>
          <dd class="kiln-stat__value kiln-num">$12,480</dd>
        </div>
      </dl>
    </div>
  </section>
</div>
`);
    const paddedBodyReport = auditPlugin(paddedBodyHtml, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(
      paddedBodyReport.warnings.filter(w => w.rule === 'nested-card-padding').length,
      1,
      'kiln-stat-grid--grouped inside plain .kiln-card__body must trigger nested-card-padding',
    );
    assert.equal(
      paddedBodyReport.warnings.filter(w => w.rule === 'nested-self-bordered').length,
      0,
      'kiln-stat-grid--grouped inside plain .kiln-card__body must not trigger nested-self-bordered',
    );
    assert.equal(paddedBodyReport.status, 'review');

    const flushBodyHtml = path.join(tmpDir, 'flush-body.html');
    fs.writeFileSync(flushBodyHtml, `<div class="kiln-admin">
  <section class="kiln-card">
    <div class="kiln-card__body kiln-card__body--flush">
      <dl class="kiln-stat-grid kiln-stat-grid--grouped">
        <div class="kiln-stat">
          <dt class="kiln-stat__label">Gross Sales</dt>
          <dd class="kiln-stat__value kiln-num">$12,480</dd>
        </div>
      </dl>
    </div>
  </section>
</div>
`);
    const flushBodyReport = auditPlugin(flushBodyHtml, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(flushBodyReport.status, 'static-pass', JSON.stringify(flushBodyReport.findings));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('auditPlugin warns on all 7 *-missing-attr interactive component activation rules and passes when wired', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-missing-attrs-'));
  try {
    const installed = path.join(tmpDir, 'assets/kiln-ui');
    fs.cpSync(fixture.assets, installed, { recursive: true });

    const rules = [
      'number-missing-attr',
      'slider-missing-attr',
      'color-missing-attr',
      'dropzone-missing-attr',
      'media-picker-missing-attr',
      'gallery-missing-attr',
      'ai-field-missing-attr',
    ];

    const missingHtml = path.join(tmpDir, 'missing.html');
    fs.writeFileSync(missingHtml, `<div class="kiln-admin">
  <div class="kiln-number">
    <button type="button" class="kiln-number__btn" data-kiln-number-dec aria-label="Decrease">-</button>
    <input type="number" class="kiln-number__input" value="1" aria-label="Quantity">
    <button type="button" class="kiln-number__btn" data-kiln-number-inc aria-label="Increase">+</button>
  </div>
  <div class="kiln-slider">
    <input type="range" class="kiln-slider__input" value="50" aria-label="Threshold">
  </div>
  <div class="kiln-color">
    <div class="kiln-color__control">
      <span class="kiln-color__swatch"><input type="color" value="#0f6cbd" aria-label="Brand color"></span>
      <input type="text" class="kiln-color__hex" value="#0f6cbd" aria-label="Hex value">
    </div>
  </div>
  <label class="kiln-dropzone">
    <input type="file" aria-label="Upload CSV">
  </label>
  <div class="kiln-media-picker">
    <input type="hidden" name="logo_id" value="">
  </div>
  <div class="kiln-gallery-grid">
    <div class="kiln-gallery-tile"></div>
  </div>
  <div class="kiln-field kiln-ai-field">
    <input type="text" class="kiln-input" aria-label="Headline">
  </div>
</div>
`);
    const enReport = auditPlugin(missingHtml, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(enReport.errors.length, 0, JSON.stringify(enReport.errors));
    assert.equal(enReport.status, 'review');
    for (const rule of rules) {
      const hits = enReport.warnings.filter((w) => w.rule === rule);
      assert.equal(hits.length, 1, `Expected 1 warning for ${rule}, got: ${JSON.stringify(enReport.warnings)}`);
      assert.ok(hits[0].hint && hits[0].spec, `Missing hint/spec for ${rule}`);
    }

    const zhReport = auditPlugin(missingHtml, { host: 'web', assets: installed, strict: true, lang: 'zh' });
    for (const rule of rules) {
      const hit = zhReport.warnings.find((w) => w.rule === rule);
      assert.ok(hit && /[\u4e00-\u9fff]/.test(hit.message) && /[\u4e00-\u9fff]/.test(hit.hint), `Expected ZH guidance for ${rule}`);
    }

    const wiredHtml = path.join(tmpDir, 'wired.html');
    fs.writeFileSync(wiredHtml, `<div class="kiln-admin">
  <div class="kiln-number" data-kiln-number>
    <button type="button" class="kiln-number__btn" data-kiln-number-dec aria-label="Decrease">-</button>
    <input type="number" class="kiln-number__input" value="1" aria-label="Quantity">
    <button type="button" class="kiln-number__btn" data-kiln-number-inc aria-label="Increase">+</button>
  </div>
  <div class="kiln-slider" data-kiln-slider>
    <input type="range" class="kiln-slider__input" value="50" aria-label="Threshold">
  </div>
  <div class="kiln-color" data-kiln-color>
    <div class="kiln-color__control">
      <span class="kiln-color__swatch"><input type="color" value="#0f6cbd" aria-label="Brand color"></span>
      <input type="text" class="kiln-color__hex" value="#0f6cbd" aria-label="Hex value">
    </div>
  </div>
  <label class="kiln-dropzone" data-kiln-dropzone>
    <input type="file" aria-label="Upload CSV">
  </label>
  <div class="kiln-media-picker" data-kiln-media-picker>
    <input type="hidden" name="logo_id" value="">
  </div>
  <div class="kiln-gallery-grid" data-kiln-gallery>
    <div class="kiln-gallery-tile"></div>
  </div>
  <div class="kiln-field kiln-ai-field" data-kiln-ai-field>
    <input type="text" class="kiln-input" aria-label="Headline">
  </div>
</div>
`);
    const wiredReport = auditPlugin(wiredHtml, { host: 'web', assets: installed, strict: true, lang: 'en' });
    assert.equal(wiredReport.status, 'static-pass', JSON.stringify(wiredReport.findings));
    assert.equal(wiredReport.findings.length, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
