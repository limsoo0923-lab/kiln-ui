import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { verifyRuntime } from '../scripts/verify-runtime.mjs';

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
