import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { verifyRuntime } from '../scripts/verify-runtime.mjs';
import { auditPlugin } from '../scripts/audit-plugin.mjs';
import { TEMPLATE_CATALOG, lookupTemplate } from '../scripts/template-lookup.mjs';
import { initProject } from '../scripts/init-project.mjs';

const repo = fileURLToPath(new URL('../', import.meta.url));
const read = (rel) => fs.readFileSync(path.join(repo, rel), 'utf8');

function createFixture(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-verify-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const write = (rel, content) => {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
    return full;
  };
  return { dir, write };
}

function rulesOf(report) {
  return report.findings.map((f) => f.rule);
}

test('category 1: missing-admin-root, nested-form (HTML & WP metabox), and modal/drawer targets', (t) => {
  const { write } = createFixture(t);

  const missingRoot = write(
    'no-root.html',
    '<!doctype html><html><body><div class="kiln-shell"><div class="kiln-card">Hi</div></div></body></html>'
  );
  const r1 = verifyRuntime(missingRoot);
  assert.ok(rulesOf(r1).includes('missing-admin-root'));
  assert.equal(r1.checks.domAndTargets.status, 'warn');

  const partial = write('partial.html', '<div class="kiln-card">Partial fragment</div>');
  assert.equal(verifyRuntime(partial).status, 'pass');

  const nestedForm = write(
    'nested.html',
    '<div class="kiln-admin"><form id="outer"><form id="inner"><button type="submit">Go</button></form></form></div>'
  );
  const rNested = verifyRuntime(nestedForm);
  assert.ok(rulesOf(rNested).includes('nested-form'));
  assert.equal(rNested.status, 'fail');

  const wpMetabox = write(
    'metabox.php',
    '<div class="kiln-admin kiln-admin--embedded kiln-admin--metabox"><form><button type="submit">Save</button></form></div>'
  );
  assert.ok(!rulesOf(verifyRuntime(wpMetabox, { host: 'web' })).includes('nested-form'));
  assert.ok(rulesOf(verifyRuntime(wpMetabox, { host: 'wp' })).includes('nested-form'));

  const deadTargets = write(
    'dead-targets.html',
    `<div class="kiln-admin">
      <button type="button" data-kiln-modal-open="missing-modal">Open modal</button>
      <button type="button" data-kiln-drawer-open="missing-drawer">Open drawer</button>
      <button type="button" data-kiln-modal-open="kiln-confirm-dialog">Built-in confirm</button>
    </div>`
  );
  const rDead = verifyRuntime(deadTargets);
  assert.deepEqual(rulesOf(rDead), ['missing-modal-target', 'missing-drawer-target']);
  assert.equal(rDead.score, 70);

  const dir = path.join(path.dirname(deadTargets), 'split');
  write(
    'split/trigger.php',
    `<div class="kiln-admin">
      <button type="button" data-kiln-modal-open="edit-modal">Edit</button>
      <button type="button" data-kiln-drawer-open="detail-drawer">Details</button>
      <button type="button" data-kiln-modal-open="<?= $dynamicId ?>">Dynamic</button>
    </div>`
  );
  write(
    'split/overlays.php',
    `<div class="kiln-modal" id="edit-modal"><div class="kiln-modal__dialog" role="dialog" aria-labelledby="t1"><h2 id="t1">Edit</h2></div></div>
     <div class="kiln-drawer" id="detail-drawer"><div class="kiln-drawer__panel" role="dialog" aria-label="Details"></div></div>`
  );
  const rSplit = verifyRuntime(dir);
  assert.equal(rSplit.status, 'pass');
  assert.equal(rSplit.score, 100);
});

test('category 2: duplicate IDs (with comment/script/template/loop/PHP exclusions) and form/save-bar closure', (t) => {
  const { write } = createFixture(t);

  const dup = write(
    'dup.html',
    `<div class="kiln-admin">
      <div id="same-id">First</div>
      <div id="same-id">Second</div>
    </div>`
  );
  const rDup = verifyRuntime(dup);
  assert.deepEqual(rulesOf(rDup), ['duplicate-id']);
  assert.equal(rDup.findings[0].line, 3);
  assert.equal(rDup.checks.idsAndForms.status, 'fail');

  const safeIds = write(
    'safe.php',
    `<div class="kiln-admin">
      <!-- <div id="dup-c"></div> -->
      <script>const x = '<div id="dup-c"></div><div id="dup-c"></div>';</script>
      <div id="dup-c">Live</div>
      <template data-kiln-repeater-template><div id="dup-c">Template</div></template>
      <?php if ($err) : ?>
        <span id="hint">Error</span>
      <?php else : ?>
        <span id="hint">OK</span>
      <?php endif; ?>
      <?php function render_a() { ?><h1 id="page-title">A</h1><?php } ?>
      <?php function render_b() { ?><h1 id="page-title">B</h1><?php } ?>
      <div id="<?= $rowId ?>">Dyn</div>
      <div id="<?= $rowId ?>">Dyn 2</div>
    </div>`
  );
  assert.equal(verifyRuntime(safeIds).status, 'pass');

  const noSubmit = write(
    'no-submit.html',
    '<div class="kiln-admin"><form data-kiln-unsaved-guard><input id="n" aria-label="Name"></form></div>'
  );
  assert.deepEqual(rulesOf(verifyRuntime(noSubmit)), ['unsaved-form-no-submit']);

  const withExternalSubmit = write(
    'ext-submit.html',
    `<div class="kiln-admin">
      <form id="settings-form" data-kiln-unsaved-guard><input id="s" aria-label="Setting"></form>
      <button type="submit" form="settings-form">Save</button>
    </div>`
  );
  assert.equal(verifyRuntime(withExternalSubmit).status, 'pass');

  const withSaveBar = write(
    'save-bar.html',
    `<div class="kiln-admin">
      <form data-kiln-unsaved-guard><input id="s" aria-label="Setting"></form>
      <div class="kiln-save-bar"><button type="button" class="kiln-btn kiln-btn--primary">Save</button></div>
    </div>`
  );
  assert.equal(verifyRuntime(withSaveBar).status, 'pass');

  const mixedBars = write(
    'mixed-bars.html',
    `<div class="kiln-admin">
      <form data-kiln-unsaved-guard><input id="s" aria-label="Setting"></form>
      <div class="kiln-save-bar"></div>
      <div class="kiln-editor-bar"></div>
    </div>`
  );
  assert.deepEqual(rulesOf(verifyRuntime(mixedBars)), ['mixed-save-bars']);
});

test('category 3: icon button labels, form control labels, and dialog role/aria-label', (t) => {
  const { write } = createFixture(t);

  const a11yBad = write(
    'a11y-bad.html',
    `<div class="kiln-admin">
      <button type="button" class="kiln-btn kiln-btn--icon"><svg><use href="/icons/kiln-ui.svg#x"></use></svg></button>
      <button type="button"><svg><use href="/icons/kiln-ui.svg#trash-2"></use></svg></button>
      <input type="text" name="email">
      <select name="role"><option>Admin</option></select>
      <textarea name="bio"></textarea>
      <div class="kiln-modal" id="m1"><div class="kiln-modal__dialog">Body</div></div>
    </div>`
  );
  const rBad = verifyRuntime(a11yBad);
  assert.deepEqual(rulesOf(rBad), [
    'form-control-no-label',
    'form-control-no-label',
    'form-control-no-label',
    'icon-button-no-label',
    'icon-button-no-label',
    'dialog-missing-a11y',
  ]);
  assert.equal(rBad.checks.a11yAndKeyboard.warnings, 6);
  assert.equal(rBad.score, 70);

  const a11yGood = write(
    'a11y-good.html',
    `<div class="kiln-admin">
      <button type="button" class="kiln-btn kiln-btn--icon" aria-label="Close"><svg><use href="/icons/kiln-ui.svg#x"></use></svg></button>
      <button type="button" title="Delete"><svg><use href="/icons/kiln-ui.svg#trash-2"></use></svg></button>
      <button type="button"><svg><use href="/icons/kiln-ui.svg#plus"></use></svg>Add</button>
      <button type="button"><svg><use href="/icons/kiln-ui.svg#menu"></use></svg><span class="kiln-sr-only">Menu</span></button>
      <label for="email">Email</label><input id="email" type="text">
      <label>Role<select name="role"><option>Admin</option></select></label>
      <textarea aria-label="Bio"></textarea>
      <input type="hidden" name="token" value="abc">
      <input type="submit" value="Go">
      <div class="kiln-modal" id="m1"><div class="kiln-modal__dialog" role="dialog" aria-labelledby="m1-t"><h2 id="m1-t">Title</h2></div></div>
      <div class="kiln-drawer" id="d1"><div class="kiln-drawer__panel" role="dialog" aria-label="Details"></div></div>
    </div>`
  );
  assert.equal(verifyRuntime(a11yGood).status, 'pass');
});

test('category 4: WP JS/CSS load order and cross-origin SVG sprites (markup + script)', (t) => {
  const { write } = createFixture(t);

  const badAssets = write(
    'bad-wp.php',
    `<!doctype html>
    <html>
    <head>
      <link rel="stylesheet" href="/assets/kiln-ui/css/kiln-ui-wp.min.css">
      <link rel="stylesheet" href="/assets/kiln-ui/css/kiln-ui.min.css">
    </head>
    <body>
      <div class="wrap kiln-admin">
        <svg><use href="https://cdn.example.com/kiln-ui/icons/kiln-ui.svg#search"></use></svg>
      </div>
      <script src="/assets/kiln-ui/js/kiln-ui.min.js"></script>
      <script src="/assets/kiln-ui/js/kiln-ui-wp.min.js"></script>
      <script>
        // https://ignored.example.com/kiln-ui.svg#commented
        KilnUI.configure({ spriteUrl: 'https://cdn.example.com/kiln-brands.svg' });
      </script>
    </body>
    </html>`
  );
  const rBad = verifyRuntime(badAssets, { host: 'wp' });
  assert.deepEqual(rulesOf(rBad), [
    'wp-js-load-order',
    'wp-css-load-order',
    'cross-origin-sprite',
    'cross-origin-sprite',
  ]);
  assert.equal(rBad.checks.assetsAndSprites.errors, 4);
  assert.equal(rBad.score, 40);

  const goodAssets = write(
    'good-wp.php',
    `<!doctype html>
    <html>
    <head>
      <link rel="stylesheet" href="/assets/kiln-ui/css/kiln-ui.min.css">
      <link rel="stylesheet" href="/assets/kiln-ui/css/kiln-ui-wp.min.css">
    </head>
    <body>
      <div class="wrap kiln-admin">
        <svg><use href="/assets/kiln-ui/icons/kiln-ui.svg#search"></use></svg>
        <!-- <use href="https://cdn.example.com/kiln-ui.svg#ignored"></use> -->
      </div>
      <script src="/assets/kiln-ui/js/kiln-ui-wp.min.js"></script>
      <script src="/assets/kiln-ui/js/kiln-ui.min.js"></script>
    </body>
    </html>`
  );
  assert.equal(verifyRuntime(goodAssets, { host: 'wp' }).status, 'pass');
});

test('supports Vue SFC, Svelte SFC, and JSX/TSX without false positives', (t) => {
  const { write } = createFixture(t);

  const vueFile = write(
    'List.vue',
    `<template>
      <div class="kiln-admin">
        <div v-for="item in items" :key="item.id" id="row-box">{{ item.name }}</div>
        <button type="button" class="kiln-btn kiln-btn--icon" aria-label="Edit" @click="() => open()">
          <svg><use href="/assets/kiln-ui/icons/kiln-ui.svg#pencil"></use></svg>
        </button>
      </div>
    </template>
    <script setup>
    const html = '<div id="dup"></div><div id="dup"></div>';
    </script>`
  );
  assert.equal(verifyRuntime(vueFile).status, 'pass');

  const svelteFile = write(
    'Panel.svelte',
    `<script>
      const items = [1, 2];
    </script>
    <div class="kiln-admin">
      {#each items as item}
        <span id="badge-item">{item}</span>
      {/each}
      <button type="button" on:click={() => save(true)}>Save</button>
    </div>`
  );
  assert.equal(verifyRuntime(svelteFile).status, 'pass');

  const jsxFile = write(
    'Orders.tsx',
    `export function Orders() {
      return (
        <div className="kiln-admin">
          <label htmlFor="q">Search</label>
          <input id="q" type="search" />
          <button type="button" onClick={() => setOpen(true)}>Open</button>
        </div>
      );
    }`
  );
  assert.equal(verifyRuntime(jsxFile).status, 'pass');
});

test('score, status, passed, strict, bilingual lang, and CLI --json exit codes', (t) => {
  const { write } = createFixture(t);

  const warnFile = write('warn.html', '<div class="kiln-admin"><input type="text"></div>');
  const rLoose = verifyRuntime(warnFile, { strict: false, lang: 'en' });
  assert.equal(rLoose.status, 'warn');
  assert.equal(rLoose.score, 95);
  assert.equal(rLoose.passed, true);
  assert.match(rLoose.findings[0].message, /missing an associated/);

  const rStrict = verifyRuntime(warnFile, { strict: true, lang: 'zh' });
  assert.equal(rStrict.status, 'warn');
  assert.equal(rStrict.score, 95);
  assert.equal(rStrict.passed, false);
  assert.match(rStrict.findings[0].message, /缺少关联的/);

  const scriptPath = path.join(repo, 'scripts/verify-runtime.mjs');
  const cliOk = spawnSync(process.execPath, [scriptPath, warnFile, '--json'], { encoding: 'utf8' });
  assert.equal(cliOk.status, 0);
  const parsedOk = JSON.parse(cliOk.stdout);
  assert.equal(parsedOk.status, 'warn');
  assert.equal(parsedOk.passed, true);

  const cliStrict = spawnSync(process.execPath, [scriptPath, warnFile, '--strict', '--json', '--lang', 'zh'], { encoding: 'utf8' });
  assert.equal(cliStrict.status, 1);
  const parsedStrict = JSON.parse(cliStrict.stdout);
  assert.equal(parsedStrict.passed, false);
  assert.equal(parsedStrict.lang, 'zh');

  const cliHelp = spawnSync(process.execPath, [scriptPath, '--help'], { encoding: 'utf8' });
  assert.equal(cliHelp.status, 0);
  assert.match(cliHelp.stdout, /--host web\|wp/);

  const cliBad = spawnSync(process.execPath, [scriptPath, warnFile, '--lang', 'fr', '--json'], { encoding: 'utf8' });
  assert.equal(cliBad.status, 2);

  // Score floors at 0
  const manyErrors = write(
    'many-errors.html',
    '<div class="kiln-admin">' +
      Array.from({ length: 8 }, (_, i) => `<button type="button" data-kiln-modal-open="m-${i}">Open</button>`).join('\n') +
      '</div>'
  );
  const rFloor = verifyRuntime(manyErrors);
  assert.equal(rFloor.score, 0);
  assert.equal(rFloor.status, 'fail');
  assert.equal(rFloor.passed, false);
});

test('runtime regressions: i18n dropzone keys, sort locale, copy root forwarding, scrollable guard & public.json', () => {
  const coreSrc = read('src/js/00-core.js');
  const formsSrc = read('src/js/08-forms.js');
  const modalSrc = read('src/js/02-modal.js');
  const publicJson = JSON.parse(read('docs/ai/public.json'));

  // 1. 00-core.js i18n presets include dropzoneInvalidType & dropzoneAllowedHint
  assert.match(coreSrc, /dropzoneInvalidType:\s*'不支持的文件类型'/);
  assert.match(coreSrc, /dropzoneAllowedHint:\s*'仅限 \{accept\}'/);
  assert.match(coreSrc, /dropzoneInvalidType:\s*'Unsupported file type'/);
  assert.match(coreSrc, /dropzoneAllowedHint:\s*'Allowed: \{accept\}'/);

  // 2. Simulate getSortLocale behavior directly from 00-core.js
  const fnMatch = coreSrc.match(/function getSortLocale\(source\) \{[\s\S]*?\n\}/);
  assert.ok(fnMatch, 'getSortLocale helper must exist in 00-core.js');
  const defaultI18n = { dropzoneInvalidType: '不支持的文件类型', dateRangeWeekdays: '一,二,三,四,五,六,日' };
  const enI18n = { dropzoneInvalidType: 'Unsupported file type', dateRangeWeekdays: 'Mo,Tu,We,Th,Fr,Sa,Su' };
  const zhRoot = { kind: 'zh' };
  const enRoot = { kind: 'en' };
  const customZhRoot = { kind: 'zh-custom' };
  const sandbox = {
    defaultI18n,
    getI18n: (src) => {
      if (src === zhRoot) return { ...defaultI18n };
      if (src === customZhRoot) return { ...defaultI18n, dropzoneInvalidType: '自定义错误' };
      return { ...enI18n };
    },
  };
  const getSortLocale = vm.runInNewContext(`(${fnMatch[0]})`, sandbox);
  assert.equal(getSortLocale(zhRoot), 'zh-CN');
  assert.equal(getSortLocale(customZhRoot), 'zh-CN');
  assert.equal(getSortLocale(enRoot), 'en');

  // 3. 08-forms.js: copyText forwards options.root to toastApi.show and t()
  const copyMatch = formsSrc.match(/function copyText\(text, options = \{\}\) \{[\s\S]*?\n  \}/);
  assert.ok(copyMatch, 'copyText must exist in 08-forms.js');
  assert.match(copyMatch[0], /t\('copySuccess',\s*root\)/);
  assert.match(copyMatch[0], /t\('copyError',\s*root\)/);
  assert.match(copyMatch[0], /root,?\s*\n\s*\}\);/);
  assert.match(formsSrc, /copyText\(value,\s*\{\s*root:\s*copyBtn/);

  // 4. 08-forms.js: data-kiln-sort-client no longer hardcodes 'zh-CN'
  assert.match(formsSrc, /const sortLocale = getSortLocale\(table\);/);
  assert.match(formsSrc, /localeCompare\(vb,\s*sortLocale\)/);
  assert.doesNotMatch(formsSrc, /localeCompare\(vb,\s*'zh-CN'\)/);

  // 5. 08-forms.js: dropzone drag-reject toast uses getI18n(zone)
  assert.match(formsSrc, /const dict = getI18n\(zone\);/);
  assert.match(formsSrc, /dict\.dropzoneInvalidType/);
  assert.match(formsSrc, /dict\.dropzoneAllowedHint/);
  assert.doesNotMatch(formsSrc, /不支持的文件类型/);

  // 6. 02-modal.js: scrollable check is scoped to activeModal
  assert.match(modalSrc, /const scrollable = target\.closest\('\.kiln-modal__body, \.kiln-drawer__body, \.kiln-phone__screen, \[data-kiln-scrollable\]'\);/);
  assert.match(modalSrc, /if \(scrollable && activeModal\.contains\(scrollable\)\) return;/);

  // 7. docs/ai/public.json includes data-kiln-scrollable in sorted order
  assert.ok(publicJson.attributes.includes('data-kiln-scrollable'));
  const sorted = [...publicJson.attributes].sort();
  assert.deepEqual(publicJson.attributes, sorted, 'public.json attributes[] must remain alphabetically sorted');
});

test('false-positive fixes: dynamic for/id matching and hidden input attribute', (t) => {
  const { write } = createFixture(t);

  const dynPhp = write(
    'dyn-label.php',
    `<div class="kiln-admin">
      <label for="order-<?php echo $name; ?>">Method</label>
      <select id="order-<?php  echo $name; ?>" name="method"><option>Express</option></select>
      <input type="file" id="hidden-upload" accept="image/*" hidden>
      <input type="text" id="other-<?php echo $other; ?>" name="other">
    </div>`
  );
  const rDyn = verifyRuntime(dynPhp, { host: 'wp', strict: true });
  assert.deepEqual(rulesOf(rDyn), ['form-control-no-label']);
  assert.equal(rDyn.findings[0].line, 5);

  const cleanPhp = write(
    'clean-dyn.php',
    `<div class="kiln-admin">
      <label for="field-<?php echo $k; ?>">Field</label>
      <input id="field-<?php echo $k; ?>" type="text" name="field">
      <input type="file" id="upload-hidden" hidden>
    </div>`
  );
  const rClean = verifyRuntime(cleanPhp, { host: 'wp', strict: true });
  assert.equal(rClean.status, 'pass');
  assert.equal(rClean.score, 100);
});

test('new rules: missing-kiln-js, table-missing-mode, overlay-primary-in-body, inline-native-handler', (t) => {
  const { write } = createFixture(t);

  // 1. missing-kiln-js
  const noJsHtml = write(
    'no-js.html',
    '<!doctype html><html><body><div class="kiln-admin"><div data-kiln-tabs></div></div></body></html>'
  );
  const rNoJs = verifyRuntime(noJsHtml, { strict: true, lang: 'en' });
  assert.deepEqual(rulesOf(rNoJs), ['missing-kiln-js']);
  assert.equal(rNoJs.checks.assetsAndSprites.warnings, 1);
  assert.equal(rNoJs.passed, false);

  const rNoJsZh = verifyRuntime(noJsHtml, { strict: true, lang: 'zh' });
  assert.match(rNoJsZh.findings[0].message, /未引入 kiln-ui/);

  const withJsHtml = write(
    'with-js.html',
    '<!doctype html><html><head><script src="assets/kiln-ui/js/kiln-ui.min.js" defer></script></head><body><div class="kiln-admin"><div data-kiln-tabs></div></div></body></html>'
  );
  assert.equal(verifyRuntime(withJsHtml, { strict: true }).score, 100);

  const phpFragment = write(
    'frag.php',
    '<div class="kiln-admin"><div data-kiln-tabs></div></div>'
  );
  assert.equal(verifyRuntime(phpFragment, { host: 'wp', strict: true }).score, 100);

  const wpEnqueueDoc = write(
    'wp-enqueued.php',
    '<?php KilnAssets::enqueue("my_hook"); ?><html><body><div class="wrap kiln-admin"><div data-kiln-tabs></div></div></body></html>'
  );
  assert.equal(verifyRuntime(wpEnqueueDoc, { host: 'wp', strict: true }).score, 100);

  const vueNoJs = write(
    'Tabs.vue',
    '<template><div class="kiln-admin"><div data-kiln-tabs></div></div></template>'
  );
  assert.equal(verifyRuntime(vueNoJs, { strict: true }).score, 100);

  // 2. table-missing-mode
  const badTable = write(
    'bad-table.html',
    '<div class="kiln-admin"><div class="kiln-table-wrap"><table class="kiln-table"><tbody></tbody></table></div></div>'
  );
  const rBadTable = verifyRuntime(badTable, { strict: true, lang: 'zh' });
  assert.deepEqual(rulesOf(rBadTable), ['table-missing-mode']);
  assert.equal(rBadTable.checks.domAndTargets.warnings, 1);
  assert.match(rBadTable.findings[0].message, /data-kiln-table/);

  const goodTables = write(
    'good-tables.html',
    `<div class="kiln-admin">
      <section class="kiln-card" data-kiln-table="adaptive"><div class="kiln-table-wrap"><table class="kiln-table"></table></div></section>
      <div class="kiln-table-wrap" data-kiln-table="compare"><table class="kiln-table"></table></div>
      <table class="kiln-table" data-kiln-table="adaptive"></table>
    </div>`
  );
  assert.equal(verifyRuntime(goodTables, { strict: true }).score, 100);

  // 3. overlay-primary-in-body
  const badOverlay = write(
    'bad-overlay.html',
    `<div class="kiln-admin">
      <div class="kiln-modal" id="m1"><div class="kiln-modal__dialog" role="dialog" aria-label="Edit">
        <div class="kiln-modal__body"><button type="button" class="kiln-btn kiln-btn--primary">Save</button></div>
        <div class="kiln-modal__foot"></div>
      </div></div>
      <div class="kiln-drawer" id="d1"><div class="kiln-drawer__panel" role="dialog" aria-label="Detail">
        <form class="kiln-drawer__body"><button type="submit" class="kiln-btn kiln-btn--primary">Apply</button></form>
        <div class="kiln-drawer__foot"></div>
      </div></div>
    </div>`
  );
  const rBadOverlay = verifyRuntime(badOverlay, { strict: true });
  assert.deepEqual(rulesOf(rBadOverlay), ['overlay-primary-in-body', 'overlay-primary-in-body']);
  assert.equal(rBadOverlay.checks.domAndTargets.warnings, 2);

  const goodOverlay = write(
    'good-overlay.html',
    `<div class="kiln-admin">
      <div class="kiln-modal" id="m1"><div class="kiln-modal__dialog" role="dialog" aria-label="Edit">
        <form id="mf" class="kiln-modal__body"><button type="button" class="kiln-btn kiln-btn--secondary">Preview</button></form>
        <div class="kiln-modal__foot"><button type="submit" form="mf" class="kiln-btn kiln-btn--primary">Save</button></div>
      </div></div>
    </div>`
  );
  assert.equal(verifyRuntime(goodOverlay, { strict: true }).score, 100);

  // 4. inline-native-handler
  const badInline = write(
    'bad-inline.html',
    `<div class="kiln-admin">
      <button type="button" onclick="alert('hi')">A</button>
      <button type="button" onclick="return confirm('sure?')">B</button>
      <button type="button" onclick="window.prompt('name')">C</button>
    </div>`
  );
  const rBadInline = verifyRuntime(badInline, { strict: false });
  assert.deepEqual(rulesOf(rBadInline), ['inline-native-handler', 'inline-native-handler', 'inline-native-handler']);
  assert.equal(rBadInline.status, 'fail');
  assert.equal(rBadInline.passed, false);
  assert.equal(rBadInline.checks.a11yAndKeyboard.errors, 3);
  assert.equal(rBadInline.score, 55);

  const badJsxInline = write(
    'bad-inline.tsx',
    'export const X = () => <div className="kiln-admin"><button type="button" onClick={() => alert("no")}>Go</button></div>;'
  );
  assert.deepEqual(rulesOf(verifyRuntime(badJsxInline)), ['inline-native-handler']);

  const goodInline = write(
    'good-inline.html',
    `<div class="kiln-admin">
      <button type="button" onclick="KilnUI.confirm({ danger: true })">Confirm</button>
      <button type="button" onclick="showAlert('ok')">Safe</button>
      <button type="button" onclick="openModal('confirm')">Modal</button>
    </div>`
  );
  assert.equal(verifyRuntime(goodInline, { strict: true }).score, 100);
});

test('official PHP examples pass verifyRuntime 100/100', () => {
  for (const rel of [
    'docs/examples/orders.php',
    'docs/examples/log-settings.php',
    'docs/examples/kiln-example.php',
  ]) {
    const report = verifyRuntime(path.join(repo, rel), { host: 'wp', strict: true });
    assert.equal(report.status, 'pass', `${rel} expected pass, got ${report.status}: ${JSON.stringify(report.findings)}`);
    assert.equal(report.score, 100, `${rel} expected score 100, got ${report.score}`);
    assert.equal(report.passed, true, `${rel} expected passed=true`);
  }
});

test('all 24 official template skeletons (12 x web/wp) pass strict audit and verify 100/100', (t) => {
  const webDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-tpl-web-'));
  const wpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-tpl-wp-'));
  t.after(() => {
    fs.rmSync(webDir, { recursive: true, force: true });
    fs.rmSync(wpDir, { recursive: true, force: true });
  });

  initProject(webDir, { host: 'web' });
  initProject(wpDir, { host: 'wp', prefix: 'tpl_test' });
  const webAssets = path.join(webDir, 'assets/kiln-ui');
  const wpAssets = path.join(wpDir, 'assets/kiln-ui');

  // Verify workbench.html itself does not nest .kiln-serp inside .kiln-card
  const wbHtml = read('docs/templates/workbench.html');
  assert.match(wbHtml, /<\/section>\s*<div class="kiln-serp"(?:\s[^>]*)?>/);

  assert.equal(TEMPLATE_CATALOG.length, 12);
  let checked = 0;
  for (const meta of TEMPLATE_CATALOG) {
    for (const host of ['web', 'wp']) {
      const targetDir = host === 'wp' ? wpDir : webDir;
      const assets = host === 'wp' ? wpAssets : webAssets;
      const res = lookupTemplate(meta.id, { host, skeletonOnly: true });
      const file = path.join(targetDir, `${meta.id}-${host}.html`);
      fs.writeFileSync(file, res.html);

      const ar = auditPlugin(file, { host, assets, strict: true });
      assert.equal(
        ar.status,
        'static-pass',
        `${meta.id}/${host} audit failed: ${JSON.stringify({ errors: ar.errors, warnings: ar.warnings, gaps: ar.gaps })}`
      );
      assert.equal(ar.passed, true, `${meta.id}/${host} audit passed must be true`);

      const vr = verifyRuntime(file, { host, strict: true });
      assert.equal(
        vr.status,
        'pass',
        `${meta.id}/${host} verify failed: ${JSON.stringify(vr.findings)}`
      );
      assert.equal(vr.score, 100, `${meta.id}/${host} verify score must be 100`);
      checked += 1;
    }
  }
  assert.equal(checked, 24);
});

test('standalone script scanning (.js/.mjs/.cjs/.ts): 4 checks, cross-file targets, and library exclusions', (t) => {
  const { dir, write } = createFixture(t);

  // 1. Standalone script checks without markup files (cross-file modal/drawer check skipped)
  const badScript = write(
    'solo/app.js',
    `// alert('ignored comment');
     /* confirm('ignored block'); spriteUrl: 'https://cdn.example.com/kiln-ui.svg' */
     const msg = "prompt('ignored string'); KilnUI.toast.show(); KilnUI.modal.open('nope');";
     const re = /alert\\(/;
     KilnUI.configure({ spriteUrl: 'https://cdn.example.com/kiln-ui.svg' });
     KilnUI.modal.open('solo-missing-modal');
     alert('bad');
     window.confirm('sure?');
     globalThis.prompt('why?');
     KilnUI.toast.show();
     KilnUI.toast.show(123);
     KilnUI.toast.show(null);
     KilnUI.toast.show(undefined);
     KilnUI.toast.show(true);
     KilnUI.toast.show(['a', 'b']);`
  );
  const rSolo = verifyRuntime(badScript, { strict: true, lang: 'en' });
  assert.deepEqual(rulesOf(rSolo), [
    'cross-origin-sprite',
    'native-dialog-in-script',
    'native-dialog-in-script',
    'native-dialog-in-script',
    'invalid-toast-call',
    'invalid-toast-call',
    'invalid-toast-call',
    'invalid-toast-call',
    'invalid-toast-call',
    'invalid-toast-call',
  ]);
  assert.equal(rSolo.checks.assetsAndSprites.errors, 1);
  assert.equal(rSolo.checks.a11yAndKeyboard.errors, 3);
  assert.equal(rSolo.checks.domAndTargets.warnings, 6);
  assert.match(rSolo.findings.find((f) => f.rule === 'invalid-toast-call').fix, /KilnUI\.toast\.show\('Title', \{ type \}\)/);

  // Bilingual check for invalid-toast-call & native-dialog-in-script
  const rSoloZh = verifyRuntime(badScript, { strict: true, lang: 'zh' });
  assert.match(rSoloZh.findings.find((f) => f.rule === 'native-dialog-in-script').message, /原生 alert\(\)/);
  assert.match(rSoloZh.findings.find((f) => f.rule === 'invalid-toast-call').message, /配置对象或标题字符串/);

  // 2. Clean script (.mjs, .cjs, .ts) positive cases (no false positives)
  write(
    'clean/actions.mjs',
    `function confirm(msg) { return Boolean(msg); }
     const helper = { prompt(q) { return q; } };
     export async function run(opts, ui) {
       helper.prompt('ok');
       ui.alert('custom');
       await KilnUI.confirm({ title: 'Delete?' });
       await window.KilnUI.prompt({ title: 'Reason' });
       KilnUI.toast.show({ type: 'success', title: 'Saved' });
       KilnUI.toast.show('Saved');
       KilnUI.toast.show('Saved', { type: 'success' });
       KilnUI.toast.show(\`Saved \${1}\`);
       KilnUI.toast.show(opts);
       KilnUI.toast.show(['a', 'b'].join(','));
       KilnUI.configure({ spriteUrl: '/assets/kiln-ui/icons/kiln-ui.svg' });
     }`
  );
  write(
    'clean/legacy.cjs',
    `module.exports = function notify(msg) { window.KilnUI.toast.show(msg, { type: 'info' }); };`
  );
  write(
    'clean/types.ts',
    `export function openEdit(id: string): void {
       KilnUI.modal.open(id);
       KilnUI.drawer.open('kiln-confirm-dialog');
       KilnUI.toast.show('Ready', { type: 'success' });
     }`
  );
  const rClean = verifyRuntime(path.join(dir, 'clean'), { strict: true });
  assert.equal(rClean.scannedFiles, 3);
  assert.equal(rClean.status, 'pass');
  assert.equal(rClean.score, 100);

  // 3. Cross-file KilnUI.modal.open / drawer.open validation when markup exists
  write(
    'cross/page.html',
    `<div class="kiln-admin">
       <div class="kiln-modal" id="live-modal"><div class="kiln-modal__dialog" role="dialog" aria-label="Live"></div></div>
       <div class="kiln-drawer" id="live-drawer"><div class="kiln-drawer__panel" role="dialog" aria-label="Drawer"></div></div>
     </div>`
  );
  write(
    'cross/handlers.ts',
    `export function bind(dynId: string) {
       KilnUI.modal.open('live-modal');
       KilnUI.drawer.open('live-drawer');
       KilnUI.modal.open('kiln-confirm-dialog');
       KilnUI.modal.open(dynId);
       KilnUI.modal.open('dead-modal');
       window.KilnUI.drawer.open('dead-drawer');
       KilnUI.toast.show(\`\${alert('nested-template')}\`);
     }`
  );
  const rCross = verifyRuntime(path.join(dir, 'cross'), { strict: true });
  assert.deepEqual(rulesOf(rCross), [
    'missing-modal-target',
    'missing-drawer-target',
    'native-dialog-in-script',
  ]);
  assert.equal(rCross.findings[0].file, 'handlers.ts');
  assert.match(rCross.findings[0].message, /dead-modal/);
  assert.match(rCross.findings[1].message, /dead-drawer/);

  // 4. Skip assets/kiln-ui/ directory and kiln-ui(-wp)?(.min)?.js library files
  write('lib-skip/assets/kiln-ui/js/kiln-ui.min.js', "alert('library');");
  write('lib-skip/assets/kiln-ui/js/vendor-helper.js', "alert('inside assets/kiln-ui');");
  write('lib-skip/custom/kiln-ui.js', "alert('core copy');");
  write('lib-skip/custom/kiln-ui-wp.min.js', "confirm('wp copy');");
  write('lib-skip/custom/app.js', "KilnUI.toast.show('OK', { type: 'success' });");
  const rSkip = verifyRuntime(path.join(dir, 'lib-skip'), { strict: true });
  assert.equal(rSkip.scannedFiles, 1);
  assert.equal(rSkip.status, 'pass');
  assert.equal(rSkip.score, 100);
});

test('KILN_LANG env var sets default language with explicit option/flag precedence', (t) => {
  const { write } = createFixture(t);
  const warnFile = write('lang.html', '<div class="kiln-admin"><input type="text"></div>');
  const scriptPath = path.join(repo, 'scripts/verify-runtime.mjs');
  const orig = process.env.KILN_LANG;
  t.after(() => {
    if (orig === undefined) delete process.env.KILN_LANG;
    else process.env.KILN_LANG = orig;
  });

  // KILN_LANG=zh applies when lang option is omitted
  process.env.KILN_LANG = 'zh';
  const rEnvZh = verifyRuntime(warnFile, { strict: true });
  assert.equal(rEnvZh.lang, 'zh');
  assert.match(rEnvZh.findings[0].message, /缺少关联的/);

  // Explicit options.lang overrides KILN_LANG
  const rOverrideEn = verifyRuntime(warnFile, { strict: true, lang: 'en' });
  assert.equal(rOverrideEn.lang, 'en');
  assert.match(rOverrideEn.findings[0].message, /missing an associated/);

  // Unsupported KILN_LANG value is ignored and falls back to 'en'
  process.env.KILN_LANG = 'fr';
  const rFallback = verifyRuntime(warnFile, { strict: true });
  assert.equal(rFallback.lang, 'en');
  assert.match(rFallback.findings[0].message, /missing an associated/);

  // CLI respects KILN_LANG and lets --lang override it
  const cliEnvZh = spawnSync(process.execPath, [scriptPath, warnFile, '--json'], {
    encoding: 'utf8',
    env: { ...process.env, KILN_LANG: 'zh' },
  });
  assert.equal(cliEnvZh.status, 0);
  assert.equal(JSON.parse(cliEnvZh.stdout).lang, 'zh');

  const cliFlagOverride = spawnSync(process.execPath, [scriptPath, warnFile, '--lang', 'en', '--json'], {
    encoding: 'utf8',
    env: { ...process.env, KILN_LANG: 'zh' },
  });
  assert.equal(cliFlagOverride.status, 0);
  assert.equal(JSON.parse(cliFlagOverride.stdout).lang, 'en');

  const cliInvalidEnv = spawnSync(process.execPath, [scriptPath, warnFile, '--json'], {
    encoding: 'utf8',
    env: { ...process.env, KILN_LANG: 'de' },
  });
  assert.equal(cliInvalidEnv.status, 0);
  assert.equal(JSON.parse(cliInvalidEnv.stdout).lang, 'en');
});

test('verifyRuntime skips .d.ts type declaration files', (t) => {
  const { dir, write } = createFixture(t);
  write('assets/kiln-ui/types/kiln-ui.d.ts', "alert('bad'); KilnUI.configure({ spriteUrl: 'https://cdn.example.com/kiln-ui.svg' });");
  write('types/global.d.ts', "confirm('bad'); export declare function prompt(): void;");
  write('app.js', "KilnUI.toast.show('Ready', { type: 'success' });");

  const report = verifyRuntime(dir, { host: 'web', strict: true });
  assert.equal(report.scannedFiles, 1);
  assert.equal(report.status, 'pass');
  assert.equal(report.score, 100);
});

test('docs/examples/web.php and full docs/examples pass verifyRuntime 100/100', () => {
  const webReport = verifyRuntime(path.join(repo, 'docs/examples/web.php'), { host: 'web', strict: true });
  assert.equal(webReport.status, 'pass', JSON.stringify(webReport.findings));
  assert.equal(webReport.score, 100);
  assert.equal(webReport.summary.total, 0);

  const examplesReport = verifyRuntime(path.join(repo, 'docs/examples'), { host: 'web', strict: true });
  assert.equal(examplesReport.status, 'pass', JSON.stringify(examplesReport.findings));
  assert.equal(examplesReport.score, 100);
  assert.equal(examplesReport.summary.total, 0);
});

test('PHP helper drawer/modal IDs are recognized without excusing KilnUI.drawer.open("missing")', (t) => {
  const { dir, write } = createFixture(t);
  write(
    'page.php',
    `<div class="kiln-admin">
      <button type="button" data-kiln-drawer-open="acct-drawer">Account</button>
      <button type="button" data-kiln-modal-open="edit-modal">Edit</button>
      <?php info_drawer( 'acct-drawer', 'Account', [], '' ); ?>
      <?php render_modal("edit-modal", "Edit"); ?>
      <?php
        // info_drawer('commented-drawer', 'Nope', [], '');
        $str = "info_drawer('quoted-drawer', 'Nope', [], '')";
        $js = "KilnUI.drawer.open('missing')";
      ?>
    </div>`
  );
  write(
    'app.js',
    `KilnUI.drawer.open('acct-drawer');
     KilnUI.modal.open('edit-modal');
     KilnUI.drawer.open('missing');
     KilnUI.drawer.open('commented-drawer');
     KilnUI.drawer.open('quoted-drawer');`
  );

  const report = verifyRuntime(dir, { host: 'web', strict: true });
  assert.deepEqual(rulesOf(report), [
    'missing-drawer-target',
    'missing-drawer-target',
    'missing-drawer-target',
  ]);
  assert.ok(report.findings[0].message.includes('missing'));
  assert.ok(report.findings[1].message.includes('commented-drawer'));
  assert.ok(report.findings[2].message.includes('quoted-drawer'));
});
