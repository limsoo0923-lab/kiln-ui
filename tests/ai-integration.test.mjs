import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { auditPlugin } from '../scripts/audit-plugin.mjs';
import { digest } from '../scripts/audit-policy.mjs';
import { initProject, inspectProject } from '../scripts/init-project.mjs';
import { packAI } from '../scripts/pack-ai.mjs';

const repo = fileURLToPath(new URL('../', import.meta.url));
const read = file => fs.readFileSync(path.join(repo, file), 'utf8');
const dist = path.join(repo, 'dist');
const policy = JSON.parse(read('docs/ai/public.json'));
const manifest = JSON.parse(read('dist/manifest.json'));

function project(t) {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-integration-'));
  t.after(() => fs.rmSync(parent, { recursive: true, force: true }));
  const base = path.join(parent, 'admin');
  const assets = path.join(base, 'assets/kiln-ui');
  fs.cpSync(dist, assets, { recursive: true });
  function write(name, content) {
    const dest = path.join(base, name);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content);
  }
  return { base, parent, assets, write, audit: options => auditPlugin(base, { host: 'web', ...options }) };
}

test('all class names are classified, all 43 baseline variants are reviewed and all 31 topics resolve', () => {
  const css = read('dist/css/kiln-ui.css') + read('dist/css/kiln-ui-wp.css');
  const classes = [...policy.classes, ...policy.internal, ...policy.wpOnly];
  assert.equal(policy.version, manifest.version);
  assert.equal(new Set(classes).size, classes.length);
  assert.deepEqual(new Set(classes), new Set([...css.matchAll(/\.(kiln-[\w-]+)/g)].map(m => m[1])));
  const js = read('dist/js/kiln-ui.js') + read('dist/js/kiln-ui-wp.js');
  for (const attr of policy.attributes) {
    const camel = attr.slice(5).replace(/-([a-z])/g, (_, char) => char.toUpperCase());
    assert.ok((js + css).includes(attr) || js.includes('dataset.' + camel), attr);
  }
  const guide = read('docs/ai/registry.md');
  const variantSection = guide.split('## 43 Commonly Confused Variants')[1].split('## Capability Boundaries')[0];
  const candidates = [...new Set([...variantSection.matchAll(/`(kiln-[\w-]+)`/g)].map(m => m[1]))];
  assert.ok(candidates.length >= 43, `Expected >=43 reviewed variants, got ${candidates.length}`);
  for (const name of candidates) {
    assert.ok((name.startsWith('kiln-toast--') ? policy.internal : policy.classes).includes(name), name);
  }
  assert.doesNotMatch(guide, /index\.html#/);
  const spec = read('docs/SPEC.md');
  for (const name of policy.classes) {
    assert.ok(spec.includes(name), `SPEC.md missing public class: ${name}`);
  }
  for (const attr of policy.attributes) {
    assert.ok(spec.includes(attr), `SPEC.md missing public attribute: ${attr}`);
  }
  const specLines = spec.split('\n').length;
  const specRefs = [...guide.matchAll(/L(\d+)[–-](\d+)/g)];
  assert.ok(specRefs.length >= 31, `Expected at least 31 SPEC line-range refs, got ${specRefs.length}`);
  for (const [, startStr, endStr] of specRefs) {
    const start = Number(startStr), end = Number(endStr);
    assert.ok(start >= 1 && end >= start && end <= specLines, `Invalid SPEC line range L${start}-${end}`);
  }
});

test('prompts.md, playground.js and AGENTS.md stay aligned on 1-click onboarding and offline audit templates', () => {
  const prompts = read('docs/ai/prompts.md');
  const playground = read('docs/playground.js');
  const agents = read('AGENTS.md');
  const enOneClick = 'Read AGENTS.md from https://github.com/limsoo0923-lab/kiln-ui and follow its steps to integrate and configure Kiln UI in this project.';
  const zhOneClick = '请阅读 https://github.com/limsoo0923-lab/kiln-ui 仓库的 AGENTS.md 文档，按照步骤为当前项目接入并配置 Kiln UI。';
  assert.doesNotMatch(playground, /kiln-grid--2|variantWidths/);
  assert.ok(prompts.includes(enOneClick), 'prompts.md missing EN 1-click prompt');
  assert.ok(prompts.includes(zhOneClick), 'prompts.md missing ZH 1-click prompt');
  assert.ok(playground.includes(enOneClick), 'playground.js missing EN 1-click prompt');
  assert.ok(playground.includes(zhOneClick), 'playground.js missing ZH 1-click prompt');
  assert.ok(agents.includes('## 0. Agent One-Click Auto-Onboarding'), 'AGENTS.md missing auto-onboarding section');
  for (const snippet of [
    'scripts/init-project.mjs <PROJECT_DIR> --host',
    'scripts/audit-plugin.mjs',
    '--assets <PROJECT_DIR>/assets/kiln-ui --strict',
    '--exclude',
    '.kiln/audit.json',
    'KilnUI.destroy',
    'KilnUI.init',
  ]) {
    assert.ok(prompts.includes(snippet), `prompts.md missing: ${snippet}`);
  }
});

test('offline distribution has local onboarding, complete hashes and a runnable isolated auditor', t => {
  const { parent, base, write } = project(t);
  write('index.html', '<main class="kiln-admin"><div data-kiln-table="adaptive"></div></main>');
  const kit = packAI(parent);
  const catalog = JSON.parse(fs.readFileSync(path.join(kit, 'kit.json')));
  assert.equal(catalog.buildId, manifest.buildId);
  for (const [file, hash] of Object.entries(catalog.files)) {
    assert.doesNotMatch(file, /trials|brief|pilot|drills|_archive|phase-[123456]|evidence/);
    const bytes = fs.readFileSync(path.join(kit, file));
    assert.equal(digest(bytes), hash);
    if (file.endsWith('.md')) {
      for (const [, href] of bytes.toString().matchAll(/\[[^\]]+\]\(([^)\s]+)\)/g)) {
        if (href.startsWith('#') || href.includes('://')) continue;
        const resolved = path.posix.join(path.posix.dirname(file), href.split('#')[0]);
        assert.ok(catalog.files[resolved], file + ' ' + href);
      }
    }
  }
  for (const file of ['index.html', 'docs.html', 'zh/index.html', 'zh/docs.html', 'docs/templates/dashboard.html', 'docs/templates/products.html', 'docs/templates/workbench.html', 'docs/templates/categories.html', 'docs/templates/list-page.html', 'docs/templates/detail-drawer.html', 'docs/templates/refunds.html', 'docs/templates/compare.html', 'docs/templates/marketing.html', 'docs/templates/finance.html', 'docs/templates/settings-page.html', 'docs/templates/entry-states.html']) {
    const html = fs.readFileSync(path.join(kit, file), 'utf8').replace(/<pre\b[\s\S]*?<\/pre>/gi, '');
    for (const [, href] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
      if (!href || /^[a-z]+:/i.test(href) || href.includes('${')) continue;
      const resolved = path.posix.join(path.posix.dirname(file), href.split('?')[0]);
      assert.ok(catalog.files[resolved], file + ' ' + href);
    }
  }
  for (const file of ['AGENTS.md', 'README.md', 'index.html', 'docs.html', 'docs/docs.js']) {
    assert.ok(fs.readFileSync(path.join(kit, file), 'utf8').includes(catalog.entry));
  }
  function run(...extra) {
    const cli = spawnSync(process.execPath, ['scripts/audit-plugin.mjs', base, '--host', 'web', '--strict', '--json', ...extra], { cwd: kit, encoding: 'utf8' });
    const result = JSON.parse(cli.stdout);
    return [cli.status, result.status];
  }
  assert.deepEqual(run('--expect', 'index.html'), [0, 'static-pass']);
  assert.deepEqual(run('--assets', path.join(kit, 'dist')), [2, 'uncovered']);
  assert.deepEqual(run('--expect', 'absent.php'), [2, 'uncovered']);
  write('view.css', '.billing-card { display: grid }');
  assert.deepEqual(run(), [1, 'review']);
  write('app.js', 'alert("test")');
  assert.deepEqual(run(), [1, 'error']);
  assert.deepEqual(run('--allow-class', 'kiln-made-up'), [2, 'uncovered']);
  fs.appendFileSync(path.join(kit, 'docs/SPEC.md'), 'changed');
  assert.deepEqual(run(), [2, 'uncovered']);
});

test('missing, tampered, ambiguous, partial, or different builds never borrow the development registry', t => {
  const { base, assets, write, audit } = project(t);
  assert.equal(audit().status, 'uncovered');
  write('index.html', '<div class="kiln-admin"></div>');
  assert.equal(audit().status, 'static-pass');
  assert.equal(auditPlugin(base).status, 'uncovered');
  write('view.vue', '<template />');
  assert.equal(audit().status, 'uncovered');
  fs.unlinkSync(path.join(base, 'view.vue'));
  write('dist/manifest.json', '{}');
  assert.equal(audit().status, 'uncovered');
  assert.equal(audit({ assets }).status, 'static-pass');
  for (const file of Object.keys(manifest.assets).filter(file => file.includes('-wp'))) fs.unlinkSync(path.join(assets, file));
  assert.equal(audit({ assets }).status, 'static-pass');
  assert.equal(audit({ assets, host: 'wp' }).status, 'uncovered');
  write('assets/kiln-ui/js/kiln-ui.min.js', 'changed');
  const changed = audit({ assets });
  assert.equal(changed.status, 'uncovered');
  assert.equal(changed.scannedFiles, 0);
  assert.match(changed.gaps.join(' '), /kiln-ui.min.js/);
  write('assets/kiln-ui/manifest.json', JSON.stringify({ ...manifest, buildId: '0'.repeat(64) }));
  assert.equal(audit({ assets }).identity.verified, false);
  write('assets/kiln-ui/manifest.json', '{');
  assert.equal(audit({ assets }).status, 'uncovered');
});

test('framework markup, copied demo dependencies, internal parts, unknown methods and host conflicts are scoped', t => {
  const { write, audit } = project(t);
  write('panel.tsx', [
    '<div className="kiln-toast--success" data-kiln-table="cards"/>',
    '<button type="button" className="kiln-invented" data-kiln-grid>Open</button>',
    '<div className={dynamic} style={{padding:4}}/>',
    'KilnUI.table.create();',
  ].join('\n'));
  write('page.html', '<script src="wp-sim.js"></script><link href="bootstrap.min.css">' +
    '<div class="kiln-app"><button type="button" onclick="confirm(1)">OK</button></div>');
  const report = audit({ host: 'wp' });
  for (const rule of ['internal-kiln-class','invalid-kiln-value','unknown-kiln-class','unknown-kiln-attribute',
    'unknown-kiln-method','demo-dependency','external-ui','native-dialog','host-mismatch','inline-layout-style']) {
    assert.ok(report.findings.some(f => f.rule === rule), rule);
  }
  assert.equal(report.errors.find(f => f.rule === 'unknown-kiln-class').line, 2);
  assert.ok(report.manual.some(line => line.includes('panel.tsx')));
  assert.deepEqual(report.scanned, ['page.html', 'panel.tsx']);
});

test('legitimate brand overrides and quoted instructions pass, copied template shells and controls fail', t => {
  const { write, audit } = project(t);
  write('theme.css', '.kiln-admin.acme { --kiln-primary: #135e96; --kiln-host-top: 48px; }');
  assert.equal(audit({ host: 'wp' }).status, 'error');
  write('usage.js', 'const label = "Avoid alert() and confirm()"; KilnUI.confirm({ title: label });');
  assert.equal(audit().status, 'static-pass');
  write('index.html', '<body class="kiln-docs-shell kiln-wp-shell"><button data-type="button">Save</button></body>');
  write('usage.js', 'const path = "//docs"; window.alert("message");');
  const report = audit();
  assert.equal(report.errors.filter(f => f.rule === 'unknown-kiln-class').length, 2);
  assert.ok(report.errors.some(f => f.rule === 'native-dialog'));
  assert.ok(report.warnings.some(f => f.rule === 'missing-button-type'));
});

test('one local drawing rule can be registered, never its neighbours, stale content, or an entire file', t => {
  const { write, audit } = project(t);
  const css = '.shop-drawing .contour { stroke: var(--kiln-primary); }';
  write('drawing.css', css);
  const report = audit();
  assert.equal(report.status, 'review');
  const { file, line, selector, sha256 } = report.warnings[0];
  const entry = { id: 'GAP-001-R1', scope: '.shop-drawing', kind: 'domain', purpose: 'outline', owner: 'shop',
    file, line, selector, sha256, host: 'web', buildId: manifest.buildId, reviewBy: '2099-01-01', exit: 'remove drawing' };
  const register = patch => write('.kiln/private-styles.json', JSON.stringify([{ ...entry, ...patch }]));
  register({});
  assert.equal(audit().status, 'static-pass');
  assert.equal(audit().exceptions.length, 1);
  write('drawing.css', css + '\n.shop-drawing .my-button { color: red }\n.shop-drawing .kiln-btn { margin: 0 }');
  const over = audit();
  assert.equal(over.exceptions.length, 1);
  assert.ok(over.errors.some(f => f.rule === 'shared-style-override'));
  assert.ok(over.warnings.some(f => f.rule === 'possible-ui-duplicate'));
  write('drawing.css', css);
  for (const patch of [{ reviewBy: '2000-01-01' }, { owner: '' }, { scope: '*' }, { buildId: 'old' }, { line: 3 }, { file: '*.css' }]) {
    register(patch);
    assert.equal(audit().status, 'error');
  }
  register({ kind: 'temporary' });
  assert.equal(audit().exceptions.length, 1);
  write('drawing.css', css.replace('primary', 'danger'));
  assert.equal(audit().status, 'error');
  write('drawing.css', '');
  assert.equal(audit().status, 'error');
  write('.kiln/private-styles.json', '[]');
  write('report.html', '<div class="kiln-filter-bar"><input class="kiln-input" type="date"><input class="kiln-input" type="date"></div>');
  assert.equal(audit().status, 'static-pass');
});

test('SPEC.md top slice index stays aligned with actual section heading lines', () => {
  const lines = read('docs/SPEC.md').split('\n');
  const tocMatches = [...read('docs/SPEC.md').matchAll(/^\| §(\d+(?:\.\d+)?)\b[^|]+\|\s*`(\d+)[–-](\d+)`\s*\|$/gm)];
  assert.ok(tocMatches.length >= 10, `Expected >=10 SPEC TOC entries, got ${tocMatches.length}`);
  for (const [, sec, startStr, endStr] of tocMatches) {
    const start = Number(startStr);
    const end = Number(endStr);
    assert.ok(start >= 1 && end >= start && end <= lines.length, `Out-of-bounds range for §${sec}: ${start}-${end}`);
    const headingLine = lines[start - 1] || '';
    assert.match(headingLine, new RegExp(`^#{2,3}\\s+${sec.replace('.', '\\.')}(?:\\.|\\s)`), `§${sec} expected at L${start}, got: ${headingLine}`);
  }
});

test('init-project --check diagnoses fresh, legacy-1x, outdated, up-to-date, wpHelper drift and stale private-styles', t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-init-diag-'));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

  const fresh = inspectProject(tmp, { host: 'wp' });
  assert.equal(fresh.state, 'fresh');
  assert.equal(fresh.duplicateAssets, false);

  // Legacy 1.x (no manifest.json)
  fs.mkdirSync(path.join(tmp, 'assets/kiln-ui/css'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'assets/kiln-ui/css/kiln-ui.min.css'), '/* 1.x */');
  const legacy = initProject(tmp, { host: 'wp', check: true });
  assert.equal(legacy.state, 'legacy-1x');

  // Outdated manifest + drifted WP helper + stale private-styles
  fs.writeFileSync(path.join(tmp, 'assets/kiln-ui/manifest.json'), JSON.stringify({
    version: '2.0.0',
    buildId: '0'.repeat(64),
    assets: { 'css/kiln-ui.min.css': '0'.repeat(64) },
  }));
  fs.mkdirSync(path.join(tmp, 'includes'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'includes/KilnAssets.php'), "<?php\nnamespace Acme\\KilnUI;\nfinal class KilnAssets { public const VERSION = '1.3.0'; }\n");
  fs.mkdirSync(path.join(tmp, '.kiln'), { recursive: true });
  fs.writeFileSync(path.join(tmp, '.kiln/private-styles.json'), JSON.stringify([
    { id: 'GAP-1', kind: 'temporary', buildId: '0'.repeat(64) },
  ]));

  const outdated = inspectProject(tmp, { host: 'wp' });
  assert.equal(outdated.state, 'outdated');
  assert.equal(outdated.wpHelper.needsUpdate, true);
  assert.equal(outdated.wpHelper.versionMismatch, true);
  assert.equal(outdated.privateStyles.staleCount, 1);
  assert.equal(outdated.privateStyles.temporaryCount, 1);
  assert.ok(outdated.warnings.length >= 2);

  // Upgrade in place without --force preserves helper and reports upgrade action + warning
  const upgraded = initProject(tmp, { host: 'wp', prefix: 'acme' });
  assert.equal(upgraded.action, 'upgrade');
  assert.ok(upgraded.skipped.includes('includes/KilnAssets.php'));
  assert.equal(upgraded.wpHelper.needsUpdate, true);

  // Upgrade with --force updates helper and reaches up-to-date
  const forced = initProject(tmp, { host: 'wp', prefix: 'acme', force: true });
  assert.equal(forced.action, 'reinstall');
  assert.equal(forced.wpHelper.needsUpdate, false);

  const upToDate = inspectProject(tmp, { host: 'wp' });
  assert.equal(upToDate.state, 'up-to-date');
  assert.equal(upToDate.wpHelper.needsUpdate, false);
});
