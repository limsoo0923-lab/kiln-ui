import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { auditPlugin } from '../scripts/audit-plugin.mjs';
import { digest } from '../scripts/audit-policy.mjs';
import { initProject, inspectProject, updateProject } from '../scripts/init-project.mjs';
import { packAI } from '../scripts/pack-ai.mjs';
import { listSpecTopics, lookupSpec, getRegistryGuide } from '../scripts/spec-lookup.mjs';
import { TEMPLATE_CATALOG, lookupTemplate } from '../scripts/template-lookup.mjs';
import { handleRpcMessage } from '../scripts/mcp-server.mjs';
import { auditZhHtmlCoverage } from '../scripts/build-docs.mjs';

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
  const expectedStateClasses = [...new Set([...css.matchAll(/\.(is-[a-z0-9-]+)/g)].map(m => m[1]))].sort();
  assert.deepEqual(policy.stateClasses, expectedStateClasses, 'public.json stateClasses must stay sorted and match dist CSS');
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
  const entrySkeleton = spawnSync(
    process.execPath,
    [path.join(repo, 'bin/kiln-ui.mjs'), 'template', 'entry', '--skeleton-only'],
    { encoding: 'utf8' }
  );
  assert.equal(entrySkeleton.status, 0, entrySkeleton.stderr);
  assert.doesNotMatch(entrySkeleton.stdout, /entry-console-art\.jpg/, 'Entry skeleton must strip demo banner image');
  const entryFull = spawnSync(
    process.execPath,
    [path.join(repo, 'bin/kiln-ui.mjs'), 'template', 'entry'],
    { encoding: 'utf8' }
  );
  assert.equal(entryFull.status, 0, entryFull.stderr);
  assert.doesNotMatch(entryFull.stdout, /entry-console-art\.jpg/, 'Entry template must strip demo banner image');
  assert.match(entryFull.stdout, /pure-CSS fallback/, 'Entry template should include replacement hint comment');
});

test('prompts.md, playground.js and AGENTS.md stay aligned on 1-click onboarding and offline audit templates', () => {
  const prompts = read('docs/ai/prompts.md');
  const playground = read('docs/playground.js');
  const agents = read('AGENTS.md');
  const enOneClick = "Read AGENTS.md from https://github.com/limsoo0923-lab/kiln-ui and follow its steps to integrate and configure Kiln UI for this project's admin UI.";
  const zhOneClick = '请阅读 https://github.com/limsoo0923-lab/kiln-ui 仓库的 AGENTS.md 文档，按照步骤为当前项目的后台接入并配置 Kiln UI。';
  assert.doesNotMatch(playground, /kiln-grid--2|variantWidths/);
  assert.ok(prompts.includes(enOneClick), 'prompts.md missing EN 1-click prompt');
  assert.ok(prompts.includes(zhOneClick), 'prompts.md missing ZH 1-click prompt');
  assert.ok(playground.includes(enOneClick), 'playground.js missing EN 1-click prompt');
  assert.ok(playground.includes(zhOneClick), 'playground.js missing ZH 1-click prompt');
  assert.ok(agents.includes('## 0. Agent One-Click Auto-Onboarding'), 'AGENTS.md missing auto-onboarding section');
  assert.match(agents, /frontend\/personal\/marketing site only/i, 'AGENTS.md missing non-admin brake guardrail');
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
  assert.ok(catalog.files['docs/ai/eval-report.md'], 'kit.json must include docs/ai/eval-report.md');
  const pkg = JSON.parse(read('package.json'));
  assert.ok(pkg.files.includes('docs/ai/eval-report.md'), 'package.json files must include docs/ai/eval-report.md');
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
      let resolved = path.posix.join(path.posix.dirname(file), href.split('?')[0]).replace(/^\.\//, '');
      if (resolved === '.' || resolved === '') resolved = 'index.html';
      else if (resolved.endsWith('/')) resolved += 'index.html';
      else if (!catalog.files[resolved] && catalog.files[resolved + '/index.html']) resolved += '/index.html';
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
  write('view.astro', '<div class="kiln-admin"></div>');
  assert.equal(audit().status, 'uncovered');
  fs.unlinkSync(path.join(base, 'view.astro'));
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

test('updateProject & kiln-ui update CLI handle guards, custom asset dirs, namespace-safe WP helper sync, domain-only private-styles sync, and Web cache-busting scan', t => {
  const bin = path.join(repo, 'bin/kiln-ui.mjs');
  const makeDir = tag => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), `kiln-update-${tag}-`));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    return dir;
  };

  // 1) Reject fresh (non-Kiln) projects
  const freshDir = makeDir('fresh');
  assert.throws(() => updateProject(freshDir, { host: 'web' }), err => err.code === 'NOT_INSTALLED');
  const cliFresh = spawnSync(process.execPath, [bin, 'update', freshDir, '--host', 'web', '--dry-run', '--json'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.equal(cliFresh.status, 1);
  assert.equal(JSON.parse(cliFresh.stdout).code, 'NOT_INSTALLED');

  // 2) Reject ambiguous duplicate asset directories unless --assets-dir is provided
  const dupDir = makeDir('dup');
  initProject(dupDir, { host: 'web', assetsDir: 'assets/kiln-ui' });
  initProject(dupDir, { host: 'web', assetsDir: 'static/old-kiln' });
  assert.throws(() => updateProject(dupDir, { host: 'web', dryRun: true }), err => err.code === 'DUPLICATE_ASSETS');

  // 3) Web custom asset dir + stale ?v= cache-busting scan + --dry-run stays read-only + up-to-date clean state
  const webDir = makeDir('web');
  const customAssets = 'static/vendor/kiln';
  fs.mkdirSync(path.join(webDir, customAssets, 'css'), { recursive: true });
  fs.writeFileSync(path.join(webDir, customAssets, 'css/kiln-ui.min.css'), '/* old */');
  fs.writeFileSync(path.join(webDir, customAssets, 'manifest.json'), JSON.stringify({
    version: '2.1.0',
    buildId: '1'.repeat(64),
    assets: { 'css/kiln-ui.min.css': '1'.repeat(64) },
  }));
  fs.writeFileSync(
    path.join(webDir, 'index.html'),
    `<link rel="stylesheet" href="./${customAssets}/css/kiln-ui.min.css?v=11111111">\n<script defer src="./${customAssets}/js/kiln-ui.min.js?v=<?= $ver ?>"></script>\n`
  );

  const webDry = updateProject(webDir, { host: 'web', dryRun: true });
  assert.equal(webDry.status, 'dry-run');
  assert.equal(webDry.changed, false);
  assert.equal(webDry.assetsDir, customAssets);
  assert.ok(webDry.assets.updated.includes(`${customAssets}/manifest.json`));
  assert.equal(webDry.cacheBustRefs.staleQueryCount, 1);
  assert.equal(webDry.cacheBustRefs.refs[0].file, 'index.html');
  assert.equal(webDry.cacheBustRefs.refs[0].currentVersion, '11111111');
  // Dry run must not mutate disk
  assert.equal(JSON.parse(fs.readFileSync(path.join(webDir, customAssets, 'manifest.json'), 'utf8')).version, '2.1.0');
  assert.equal(fs.existsSync(path.join(webDir, 'assets/kiln-ui')), false);

  const webUp = updateProject(webDir, { host: 'web' });
  assert.equal(webUp.status, 'updated');
  assert.equal(webUp.changed, true);
  assert.equal(webUp.assetsDir, customAssets);
  assert.equal(fs.existsSync(path.join(webDir, 'assets/kiln-ui')), false, 'must update custom dir in place without creating default duplicate');
  assert.equal(JSON.parse(fs.readFileSync(path.join(webDir, customAssets, 'manifest.json'), 'utf8')).version, manifest.version);

  // After refreshing ?v=<shortBuildId>, subsequent update reports up-to-date
  fs.writeFileSync(
    path.join(webDir, 'index.html'),
    `<link rel="stylesheet" href="./${customAssets}/css/kiln-ui.min.css?v=${manifest.buildId.slice(0, 8)}">\n`
  );
  const webDone = updateProject(webDir, { host: 'web', dryRun: true });
  assert.equal(webDone.status, 'up-to-date');
  assert.equal(webDone.needsAction, false);

  // 4) WP namespace-safe helper sync + custom method protection + domain-only private-styles sync
  const wpDir = makeDir('wp');
  fs.mkdirSync(path.join(wpDir, 'assets/kiln-ui/css'), { recursive: true });
  fs.writeFileSync(path.join(wpDir, 'assets/kiln-ui/css/kiln-ui.min.css'), '/* old */');
  fs.writeFileSync(path.join(wpDir, 'assets/kiln-ui/manifest.json'), JSON.stringify({
    version: '2.0.0',
    buildId: '0'.repeat(64),
    assets: { 'css/kiln-ui.min.css': '0'.repeat(64) },
  }));
  fs.mkdirSync(path.join(wpDir, 'includes'), { recursive: true });
  const customHelperContent = [
    '<?php',
    'namespace ShopCore\\Admin\\KilnUI;',
    'final class KilnAssets {',
    "  public const VERSION = '2.0.0';",
    '  public static function custom_badge(): string { return ""; }',
    '}',
  ].join('\n') + '\n';
  fs.writeFileSync(path.join(wpDir, 'includes/KilnAssets.php'), customHelperContent);
  fs.mkdirSync(path.join(wpDir, '.kiln'), { recursive: true });
  fs.writeFileSync(path.join(wpDir, '.kiln/private-styles.json'), JSON.stringify([
    { id: 'DOM-1', kind: 'domain', buildId: '0'.repeat(64) },
    { id: 'TMP-1', kind: 'temporary', buildId: '0'.repeat(64) },
  ], null, 2));

  // Customized helper must NOT be overwritten by --sync-helper without --force
  const wpSafe = updateProject(wpDir, { host: 'wp', syncHelper: true, syncPrivateStyles: true });
  assert.equal(wpSafe.status, 'updated');
  assert.equal(wpSafe.wpHelper.syncAction, 'skipped-customized');
  assert.deepEqual(wpSafe.wpHelper.customMethods, ['custom_badge']);
  assert.equal(fs.readFileSync(path.join(wpDir, 'includes/KilnAssets.php'), 'utf8'), customHelperContent);

  // Domain entry updated to latest buildId; temporary entry intentionally NOT auto-renewed
  assert.equal(wpSafe.privateStyles.syncAction, 'updated-domain');
  assert.deepEqual(wpSafe.privateStyles.updatedIds, ['DOM-1']);
  const psAfter = JSON.parse(fs.readFileSync(path.join(wpDir, '.kiln/private-styles.json'), 'utf8'));
  assert.equal(psAfter.find(x => x.id === 'DOM-1').buildId, manifest.buildId);
  assert.equal(psAfter.find(x => x.id === 'TMP-1').buildId, '0'.repeat(64));

  // Uncustomized helper with custom namespace: CLI update --sync-helper preserves original namespace (no --prefix needed)
  fs.writeFileSync(
    path.join(wpDir, 'includes/KilnAssets.php'),
    "<?php\nnamespace ShopCore\\Admin\\KilnUI;\nfinal class KilnAssets { public const VERSION = '2.0.0'; }\n"
  );
  const cliWpSync = spawnSync(
    process.execPath,
    [bin, 'update', wpDir, '--host', 'wp', '--sync-helper', '--json'],
    { cwd: repo, encoding: 'utf8', timeout: 5000 }
  );
  assert.equal(cliWpSync.status, 0, cliWpSync.stderr + cliWpSync.stdout);
  const cliWpJson = JSON.parse(cliWpSync.stdout);
  assert.equal(cliWpJson.wpHelper.syncAction, 'updated');
  assert.equal(cliWpJson.wpHelper.needsUpdate, false);
  const syncedPhp = fs.readFileSync(path.join(wpDir, 'includes/KilnAssets.php'), 'utf8');
  assert.match(syncedPhp, /^namespace ShopCore\\Admin\\KilnUI;/m);
  assert.doesNotMatch(syncedPhp, /namespace MyPlugin\\KilnUI;/);
  assert.match(syncedPhp, new RegExp(`VERSION\\s*=\\s*'${manifest.version.replace(/\./g, '\\.')}'`));

  // Also verify init --host wp --force without --prefix preserves existing namespace
  const cliInitForce = spawnSync(
    process.execPath,
    [bin, 'init', wpDir, '--host', 'wp', '--force', '--json'],
    { cwd: repo, encoding: 'utf8', timeout: 5000 }
  );
  assert.equal(cliInitForce.status, 0, cliInitForce.stderr + cliInitForce.stdout);
  assert.match(fs.readFileSync(path.join(wpDir, 'includes/KilnAssets.php'), 'utf8'), /^namespace ShopCore\\Admin\\KilnUI;/m);
});

test('audit-plugin attaches self-healing hints, spec refs, and fuzzy candidates', t => {
  const { write, audit } = project(t);
  write('bad.html', [
    '<div class="kiln-admin kiln-admin--fullbleed">',
    '  <button class="kiln-btn kiln-btn--primry" data-kiln-tabl="adaptive">Save</button>',
    '  <div data-kiln-table="cards"></div>',
    '  <svg><use href="assets/kiln-ui/icons/kiln-ui.svg#trsh"></use></svg>',
    '  <div class="kiln-drawer__body"><div class="kiln-card">nested</div></div>',
    '  <script>KilnUI.toast.shw({ title: "x" });</script>',
    '</div>',
  ].join('\n'));
  const report = audit({ host: 'web' });

  const clsErr = report.errors.find(f => f.rule === 'unknown-kiln-class' && f.message.includes('kiln-btn--primry'));
  assert.ok(clsErr?.suggestions?.includes('kiln-btn--primary'), JSON.stringify(clsErr));
  assert.ok(clsErr?.hint && clsErr?.spec, JSON.stringify(clsErr));

  const wpOnlyErr = report.errors.find(f => f.rule === 'unknown-kiln-class' && f.message.includes('kiln-admin--fullbleed'));
  assert.match(wpOnlyErr?.hint || '', /WordPress/);

  const attrErr = report.errors.find(f => f.rule === 'unknown-kiln-attribute');
  assert.ok(attrErr?.suggestions?.includes('data-kiln-table'), JSON.stringify(attrErr));

  const valErr = report.errors.find(f => f.rule === 'invalid-kiln-value');
  assert.deepEqual(valErr?.suggestions, ['adaptive', 'compare']);

  const iconErr = report.errors.find(f => f.rule === 'unknown-kiln-icon');
  assert.ok(iconErr?.suggestions?.includes('trash-2'), JSON.stringify(iconErr));

  const methodErr = report.errors.find(f => f.rule === 'unknown-kiln-method');
  assert.ok(methodErr?.suggestions?.includes('toast.show'), JSON.stringify(methodErr));

  const btnWarn = report.warnings.find(f => f.rule === 'missing-button-type');
  assert.match(btnWarn?.hint || '', /type="button"/);

  const nestedWarn = report.warnings.find(f => f.rule === 'nested-drawer-card');
  assert.match(nestedWarn?.hint || '', /kiln-section/);
});

test('spec-lookup slices SPEC.md finely for English, Chinese, class, and method queries', () => {
  const topics = listSpecTopics(repo);
  const specLines = read('docs/SPEC.md').split('\n').length;
  assert.ok(topics.length >= 40, `Expected >=40 spec topics, got ${topics.length}`);
  for (const t of topics) {
    assert.ok(t.startLine >= 1 && t.endLine >= t.startLine && t.endLine <= specLines, JSON.stringify(t));
    assert.equal(t.ref, `docs/SPEC.md#L${t.startLine}-L${t.endLine}`);
  }

  const drawer = lookupSpec('drawer', { kilnRoot: repo });
  assert.ok(drawer.slices.some(s => /Drawer/i.test(s.heading)), 'drawer slice missing');
  assert.ok(drawer.classes.includes('kiln-drawer'));

  const zhDrawer = lookupSpec('抽屉', { kilnRoot: repo });
  assert.ok(zhDrawer.slices.some(s => /Drawer/i.test(s.heading)), 'ZH 抽屉 slice missing');

  const zhStream = lookupSpec('流式', { kilnRoot: repo });
  assert.ok(zhStream.methods.includes('aiStream'), JSON.stringify(zhStream.methods));

  const stepper = lookupSpec('kiln-stepper', { kilnRoot: repo });
  assert.ok(stepper.slices.some(s => /Stepper/i.test(s.heading)), 'kiln-stepper slice missing');

  const aiStream = lookupSpec('aiStream', { kilnRoot: repo });
  assert.ok(aiStream.methods.includes('aiStream'));
  assert.ok(aiStream.slices.length >= 1);
});

test('unified kiln-ui CLI executes version, help, spec, check, and audit cleanly', t => {
  const { base, write } = project(t);
  write('index.html', '<main class="kiln-admin"><div class="kiln-shell"></div></main>');
  const bin = path.join(repo, 'bin/kiln-ui.mjs');
  const run = (...args) => spawnSync(process.execPath, [bin, ...args], { cwd: repo, encoding: 'utf8', timeout: 5000 });

  const ver = run('--version');
  assert.equal(ver.status, 0);
  assert.match(ver.stdout, new RegExp(`kiln-ui v${manifest.version}`));

  const help = run('--help');
  assert.equal(help.status, 0);
  assert.match(help.stdout, /kiln-ui spec/);
  assert.match(help.stdout, /kiln-ui mcp/);

  const specRes = run('spec', 'drawer', '--json');
  assert.equal(specRes.status, 0);
  const specJson = JSON.parse(specRes.stdout);
  assert.ok(specJson.slices.length >= 1);

  const checkRes = run('check', base, '--host', 'web', '--json');
  assert.equal(checkRes.status, 0);
  assert.equal(JSON.parse(checkRes.stdout).state, 'up-to-date');

  const auditRes = run('audit', base, '--host', 'web', '--strict', '--json');
  assert.equal(auditRes.status, 0);
  assert.equal(JSON.parse(auditRes.stdout).status, 'static-pass');
});

test('local zero-dependency MCP server supports handleRpcMessage and stdio NDJSON + Content-Length frames', t => {
  const { base, write } = project(t);
  write('index.html', '<main class="kiln-admin"><div class="kiln-shell"></div></main>');

  // Direct handler assertions
  const init = handleRpcMessage({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } });
  assert.equal(init.result.serverInfo.name, 'kiln-ui');
  assert.equal(init.result.serverInfo.version, manifest.version);
  assert.equal(handleRpcMessage({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
  assert.deepEqual(handleRpcMessage({ jsonrpc: '2.0', id: 2, method: 'ping' }).result, {});
  const toolsList = handleRpcMessage({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
  assert.deepEqual(toolsList.result.tools.map(x => x.name), ['kiln_spec', 'kiln_list_topics', 'kiln_check', 'kiln_audit', 'kiln_template', 'kiln_verify']);
  const unknown = handleRpcMessage({ jsonrpc: '2.0', id: 4, method: 'nope/missing' });
  assert.equal(unknown.error.code, -32601);

  const bin = path.join(repo, 'bin/kiln-ui.mjs');
  const requests = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'kiln_spec', arguments: { query: '抽屉', maxSlices: 1 } } },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'kiln_list_topics', arguments: {} } },
    { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'kiln_check', arguments: { targetDir: base, host: 'web' } } },
    { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'kiln_audit', arguments: { targets: [base], host: 'web', strict: true } } },
  ];

  // NDJSON transport
  const ndjsonIn = requests.map(r => JSON.stringify(r)).join('\n') + '\n';
  const ndjsonRun = spawnSync(process.execPath, [bin, 'mcp'], { cwd: repo, input: ndjsonIn, encoding: 'utf8', timeout: 5000 });
  assert.equal(ndjsonRun.status, 0, ndjsonRun.stderr);
  const ndjsonOut = ndjsonRun.stdout.trim().split('\n').map(line => JSON.parse(line));
  assert.equal(ndjsonOut.length, 5);
  assert.equal(JSON.parse(ndjsonOut[1].result.content[0].text).slices.length, 1);
  assert.ok(JSON.parse(ndjsonOut[2].result.content[0].text).length >= 40);
  assert.equal(JSON.parse(ndjsonOut[3].result.content[0].text).state, 'up-to-date');
  assert.equal(JSON.parse(ndjsonOut[4].result.content[0].text).status, 'static-pass');

  // Content-Length transport
  const framedIn = requests
    .map(r => {
      const body = JSON.stringify(r);
      return `Content-Length: ${Buffer.byteLength(body, 'utf8')}\r\n\r\n${body}`;
    })
    .join('');
  const framedRun = spawnSync(process.execPath, [bin, 'mcp'], { cwd: repo, input: framedIn, encoding: 'utf8', timeout: 5000 });
  assert.equal(framedRun.status, 0, framedRun.stderr);
  const framedMsgs = [];
  let raw = Buffer.from(framedRun.stdout, 'utf8');
  while (raw.length > 0) {
    const sep = raw.indexOf('\r\n\r\n');
    assert.ok(sep > 0);
    const len = Number(raw.subarray(0, sep).toString('utf8').match(/Content-Length:\s*(\d+)/i)[1]);
    framedMsgs.push(JSON.parse(raw.subarray(sep + 4, sep + 4 + len).toString('utf8')));
    raw = raw.subarray(sep + 4 + len);
  }
  assert.equal(framedMsgs.length, 5);
  assert.equal(framedMsgs[0].result.serverInfo.name, 'kiln-ui');
});

test('llms.txt and skills/kiln-ui/SKILL.md match version contract and link integrity', () => {
  const llms = read('llms.txt');
  assert.ok(llms.includes(`v${manifest.version}`), 'llms.txt version mismatch');
  for (const link of [
    'https://kilnui.r-66.cn/AGENTS.md',
    'https://kilnui.r-66.cn/docs/ai/registry.md',
    'https://kilnui.r-66.cn/docs/SPEC.md',
    'https://kilnui.r-66.cn/docs/ai/public.json',
    'https://kilnui.r-66.cn/docs/INTEGRATION.md',
    'https://kilnui.r-66.cn/docs/ai/audit.md',
    'https://kilnui.r-66.cn/docs/ai/prompts.md',
    'https://kilnui.r-66.cn/docs/ai/feedback.md',
    'kiln-ui mcp',
  ]) {
    assert.ok(llms.includes(link), `llms.txt missing: ${link}`);
  }

  const skill = read('skills/kiln-ui/SKILL.md');
  const fmMatch = skill.match(/^---\n([\s\S]*?)\n---/);
  assert.ok(fmMatch, 'SKILL.md missing YAML frontmatter');
  assert.match(fmMatch[1], /^name:\s*kiln-ui$/m);
  assert.match(fmMatch[1], /Kiln UI/);
  assert.match(fmMatch[1], /manifest\.json/, 'SKILL.md description should guard trigger scope with manifest.json');
  assert.doesNotMatch(fmMatch[1], /v\d+\.\d+\.\d+/, 'SKILL.md frontmatter should stay version-free to avoid going stale');
  assert.ok(skill.includes('npx -y https://kilnui.r-66.cn/cli.tgz'), 'SKILL.md should prefer official HTTPS cli.tgz');
  assert.ok(skill.includes('npx -y github:limsoo0923-lab/kiln-ui'), 'SKILL.md should keep GitHub npx fallback');
  assert.ok(llms.includes('https://kilnui.r-66.cn/cli.tgz'), 'llms.txt should document official HTTPS cli.tgz');
  assert.ok(read('AGENTS.md').includes('https://kilnui.r-66.cn/cli.tgz'), 'AGENTS.md should document official HTTPS cli.tgz');
  assert.ok(llms.includes('https://kilnui.r-66.cn/skills/kiln-ui/references/check.md'), 'llms.txt should link references/check.md');
  assert.ok(llms.includes('https://kilnui.r-66.cn/skills/kiln-ui/references/update.md'), 'llms.txt should link references/update.md');
  assert.ok(llms.includes('kiln-ui update'), 'llms.txt should document kiln-ui update');
  assert.ok(llms.includes('kiln-ui inspect'), 'llms.txt should document kiln-ui inspect');
  assert.match(skill, /Never silently upgrade/i, 'SKILL.md should prohibit silent upgrades');
  assert.match(skill, /references\/check\.md/, 'SKILL.md should route inspections to references/check.md');
  assert.match(skill, /references\/update\.md/, 'SKILL.md should route upgrades to references/update.md');
  for (const expected of ['check', 'init', 'spec', 'audit', 'kiln_spec', 'kiln_audit']) {
    assert.ok(skill.includes(expected), `SKILL.md missing: ${expected}`);
  }

  // Enforce single top-level skill directory to prevent duplicate manifest.json trigger collisions
  const topSkillDirs = fs.readdirSync(path.join(repo, 'skills'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  assert.deepEqual(topSkillDirs, ['kiln-ui'], 'skills/ must expose only one top-level skill directory (kiln-ui)');

  const checkPlaybook = read('skills/kiln-ui/references/check.md');
  assert.doesNotMatch(checkPlaybook, /^---\n/m, 'references/check.md must not carry top-level YAML skill frontmatter');
  assert.match(checkPlaybook, /Read-only inspector by default/i);
  for (const expected of ['inspect', '--print-probe', '--allow-version-mismatch', 'audit', 'verify', 'utility-css-drift', 'bare-native-control', 'inline-svg-icon']) {
    assert.ok(checkPlaybook.includes(expected), `references/check.md missing: ${expected}`);
  }

  const updatePlaybook = read('skills/kiln-ui/references/update.md');
  assert.doesNotMatch(updatePlaybook, /^---\n/m, 'references/update.md must not carry top-level YAML skill frontmatter');
  for (const expected of ['--dry-run', '--sync-helper', '--sync-private-styles', 'hasCustomChanges', 'temporary', 'spec --wp-helper', 'audit', 'verify', 'inspect']) {
    assert.ok(updatePlaybook.includes(expected), `references/update.md missing: ${expected}`);
  }

  const prompts = read('docs/ai/prompts.md');
  assert.ok(prompts.includes('Check whether this project\'s Kiln UI installation is outdated'));
  assert.ok(prompts.includes('先只读检查当前项目的 Kiln UI 是否有新版'));

  const enHome = read('index.html');
  const zhHome = read('zh/index.html');
  for (const [name, html] of [['index.html', enHome], ['zh/index.html', zhHome]]) {
    assert.ok(!html.includes('href="./index.html"'), `${name} should not link to ./index.html`);
    assert.ok(!html.includes('href="./zh/index.html"'), `${name} should not link to ./zh/index.html`);
    assert.ok(!html.includes('href="../index.html"'), `${name} should not link to ../index.html`);
  }
  assert.ok(enHome.includes('href="./"'), 'index.html should link to ./');
  assert.ok(enHome.includes('href="./zh/"'), 'index.html should link to ./zh/');
  assert.ok(zhHome.includes('href="../"'), 'zh/index.html should link to ../');
});

test('zh/docs.html achieves 100% localized UI copy with zero untranslated leaks', () => {
  const zhDocs = read('zh/docs.html');
  const demoDict = JSON.parse(read('docs/i18n/docs.zh-demos.json'));
  assert.ok(Object.keys(demoDict).length >= 900, 'docs.zh-demos.json unexpectedly small');
  for (const [k, v] of Object.entries(demoDict)) {
    assert.equal(typeof v, 'string', `Invalid value for ${k}`);
    assert.ok(v.trim().length > 0, `Empty translation for ${k}`);
  }
  const { untranslatedTexts, untranslatedAttrs } = auditZhHtmlCoverage(zhDocs);
  assert.deepEqual(untranslatedTexts, [], `Untranslated texts in zh/docs.html: ${untranslatedTexts.slice(0, 10).join(' | ')}`);
  assert.deepEqual(untranslatedAttrs, [], `Untranslated attrs in zh/docs.html: ${untranslatedAttrs.slice(0, 10).join(' | ')}`);
});

test('all 48 template outputs are sanitized, free of dead .html links, preserve subtitles, and pass strict audit', t => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-tpl-48-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
  const installed = path.join(tmpDir, 'assets/kiln-ui');
  fs.cpSync(dist, installed, { recursive: true });

  const templateIdSet = new Set(TEMPLATE_CATALOG.map(item => item.id));
  let checked = 0;

  for (const meta of TEMPLATE_CATALOG) {
    for (const host of ['web', 'wp']) {
      for (const skeletonOnly of [false, true]) {
        const res = lookupTemplate(meta.id, { kilnRoot: repo, host, skeletonOnly });
        const label = `${meta.id} (host=${host}, skeletonOnly=${skeletonOnly})`;

        assert.doesNotMatch(res.html, /岚物/, `${label} must not contain demo brand 岚物`);
        assert.doesNotMatch(res.html, /looma/i, `${label} must not contain demo domain/slug looma`);

        for (const m of res.html.matchAll(/\bhref\s*=\s*["']([^"']*\.html(?:#[^"']*)?)["']/gi)) {
          const href = m[1];
          if (/^(?:https?:|\/\/)/i.test(href)) continue;
          const base = href.replace(/^\.\//, '').split('#')[0].replace(/\.html$/i, '');
          assert.ok(!templateIdSet.has(base), `${label} has cross-page demo .html dead link: ${href}`);
        }

        if (skeletonOnly) {
          assert.doesNotMatch(
            res.html,
            /<(?:p|dd)\b[^>]*class="[^"]*\b(?:kiln-page-sub|kiln-subtitle|kiln-card__desc|kiln-hint)\b[^"]*"[^>]*>[^<]*…<\/(?:p|dd)>/i,
            `${label} truncated a protected subtitle/description`
          );
        }

        const outFile = path.join(tmpDir, `${meta.id}-${host}-${skeletonOnly ? 'skel' : 'full'}.html`);
        fs.writeFileSync(outFile, res.html, 'utf8');
        const report = auditPlugin(outFile, { host, assets: installed, strict: true });
        assert.equal(report.lang, 'en', `${label} audit should default to English`);
        assert.equal(report.status, 'static-pass', `${label} failed strict audit: ${JSON.stringify(report.findings)}`);
        assert.equal(report.passed, true, `${label} should pass strict audit`);
        checked += 1;
      }
    }
  }

  assert.equal(checked, 48);

  // Verify buildSkeleton trims >120-char regular prose cleanly while preserving protected classes.
  const synthDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-tpl-prose-'));
  t.after(() => fs.rmSync(synthDir, { recursive: true, force: true }));
  const synthTplDir = path.join(synthDir, 'docs/templates');
  fs.mkdirSync(synthTplDir, { recursive: true });
  const longSub = 'A'.repeat(135);
  const longProse = 'This is a very long regular paragraph describing workflow rules and operational context in complete words. Second sentence extends beyond one hundred and twenty characters easily.';
  fs.writeFileSync(
    path.join(synthTplDir, 'dashboard.html'),
    `<!doctype html><html lang="en"><head><title>Test</title></head><body><main class="kiln-admin"><p class="kiln-page-sub">${longSub}</p><p>${longProse}</p></main></body></html>`
  );
  const synthSkel = lookupTemplate('dashboard', { kilnRoot: synthDir, host: 'web', skeletonOnly: true });
  assert.ok(synthSkel.html.includes(`<p class="kiln-page-sub">${longSub}</p>`), 'Protected .kiln-page-sub must not be truncated');
  assert.ok(synthSkel.html.includes('<p>This is a very long regular paragraph describing workflow rules and operational context in complete words.</p>'), 'Long regular <p> should trim at complete sentence boundary');
});

test('initProject bundles types/kiln-ui.d.ts by default for web (toggleable via --ts/--no-types) and audit/verify skip it', t => {
  const bin = path.join(repo, 'bin/kiln-ui.mjs');
  const makeDir = () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-init-types-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    return dir;
  };

  // 1) Web default copies assets/kiln-ui/types/kiln-ui.d.ts and audit/verify skip it cleanly
  const webDir = makeDir();
  const webInit = initProject(webDir, { host: 'web' });
  assert.equal(webInit.typesFile, path.join('assets', 'kiln-ui', 'types', 'kiln-ui.d.ts'));
  assert.ok(fs.existsSync(path.join(webDir, 'assets/kiln-ui/types/kiln-ui.d.ts')));
  assert.ok(webInit.copiedCount >= 1);
  fs.writeFileSync(path.join(webDir, 'index.html'), '<main class="kiln-admin"><div class="kiln-shell"><h1 class="kiln-title">OK</h1></div></main>\n');
  const webAudit = auditPlugin(webDir, { host: 'web', strict: true, lang: 'en' });
  assert.equal(webAudit.status, 'static-pass', JSON.stringify(webAudit, null, 2));
  assert.equal(webAudit.passed, true);
  assert.ok(!webAudit.scanned.some(f => f.endsWith('.d.ts')), `audit must skip .d.ts files: ${webAudit.scanned}`);
  const webVerify = spawnSync(process.execPath, [bin, 'verify', webDir, '--host', 'web', '--strict', '--json'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.equal(webVerify.status, 0, webVerify.stdout + webVerify.stderr);
  const webVerifyJson = JSON.parse(webVerify.stdout);
  assert.equal(webVerifyJson.status, 'pass');
  assert.equal(webVerifyJson.score, 100);
  assert.equal(webVerifyJson.passed, true);

  // 2) Web with types: false and CLI --no-types skip copying .d.ts
  const webNoTypesDir = makeDir();
  const webNoTypes = initProject(webNoTypesDir, { host: 'web', types: false });
  assert.equal(webNoTypes.typesFile, null);
  assert.equal(fs.existsSync(path.join(webNoTypesDir, 'assets/kiln-ui/types/kiln-ui.d.ts')), false);

  const webCliNoTypesDir = makeDir();
  const cliNoTypes = spawnSync(process.execPath, [bin, 'init', webCliNoTypesDir, '--host', 'web', '--no-types', '--json'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.equal(cliNoTypes.status, 0, cliNoTypes.stderr);
  assert.equal(JSON.parse(cliNoTypes.stdout).typesFile, null);
  assert.equal(fs.existsSync(path.join(webCliNoTypesDir, 'assets/kiln-ui/types/kiln-ui.d.ts')), false);

  // 3) WP default omits .d.ts, while types: true and CLI --ts opt in
  const wpDefaultDir = makeDir();
  const wpDefault = initProject(wpDefaultDir, { host: 'wp', prefix: 'acme_shop' });
  assert.equal(wpDefault.typesFile, null);
  assert.equal(fs.existsSync(path.join(wpDefaultDir, 'assets/kiln-ui/types/kiln-ui.d.ts')), false);

  const wpTsDir = makeDir();
  const wpTs = initProject(wpTsDir, { host: 'wp', prefix: 'acme_shop', types: true });
  assert.equal(wpTs.typesFile, path.join('assets', 'kiln-ui', 'types', 'kiln-ui.d.ts'));
  assert.ok(fs.existsSync(path.join(wpTsDir, 'assets/kiln-ui/types/kiln-ui.d.ts')));

  const wpCliTsDir = makeDir();
  const cliWpTs = spawnSync(process.execPath, [bin, 'init', wpCliTsDir, '--host', 'wp', '--prefix', 'acme_ts', '--ts', '--json'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.equal(cliWpTs.status, 0, cliWpTs.stderr);
  assert.equal(JSON.parse(cliWpTs.stdout).typesFile, path.join('assets', 'kiln-ui', 'types', 'kiln-ui.d.ts'));
  assert.ok(fs.existsSync(path.join(wpCliTsDir, 'assets/kiln-ui/types/kiln-ui.d.ts')));
});

test('spec --compact and --max-chars work via CLI and MCP kiln_spec with balanced code fences', () => {
  const bin = path.join(repo, 'bin/kiln-ui.mjs');
  const totalSliceChars = res => (res.slices || []).reduce((sum, s) => sum + (s.content || '').length, 0);
  const assertClosedFences = text => {
    const count = (String(text || '').match(/^\s*```/gm) || []).length;
    assert.equal(count % 2, 0, `Unclosed fenced code block detected:\n${text}`);
  };

  // CLI: spec drawer --compact --max-chars 1200 --json
  const cliRes = spawnSync(process.execPath, [bin, 'spec', 'drawer', '--compact', '--max-chars', '1200', '--json'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.equal(cliRes.status, 0, cliRes.stderr);
  const cliJson = JSON.parse(cliRes.stdout);
  assert.equal(cliJson.compact, true);
  assert.equal(cliJson.maxChars, 1200);
  assert.equal(cliJson.truncated, true);
  assert.ok(cliJson.slices.length >= 1);
  assert.ok(totalSliceChars(cliJson) <= 1200, `Expected total slice chars <= 1200, got ${totalSliceChars(cliJson)}`);
  for (const s of cliJson.slices) {
    assertClosedFences(s.content);
  }

  // CLI also rejects invalid --max-chars < 400
  const badMax = spawnSync(process.execPath, [bin, 'spec', 'drawer', '--max-chars=100', '--json'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.notEqual(badMax.status, 0);

  // MCP: kiln_spec with compact + maxChars
  const mcpResp = handleRpcMessage({
    jsonrpc: '2.0',
    id: 101,
    method: 'tools/call',
    params: {
      name: 'kiln_spec',
      arguments: { query: 'drawer', compact: true, maxChars: 1200 },
    },
  });
  const mcpJson = JSON.parse(mcpResp.result.content[0].text);
  assert.equal(mcpJson.compact, true);
  assert.equal(mcpJson.maxChars, 1200);
  assert.equal(mcpJson.truncated, true);
  assert.ok(totalSliceChars(mcpJson) <= 1200, `Expected MCP total slice chars <= 1200, got ${totalSliceChars(mcpJson)}`);
  for (const s of mcpJson.slices) {
    assertClosedFences(s.content);
  }
});

test('template --section and --max-chars work via CLI and MCP kiln_template and report availableSections', () => {
  const bin = path.join(repo, 'bin/kiln-ui.mjs');

  // CLI: orders --section table
  const tableCli = spawnSync(process.execPath, [bin, 'template', 'orders', '--section', 'table', '--json'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.equal(tableCli.status, 0, tableCli.stderr);
  const tableJson = JSON.parse(tableCli.stdout);
  assert.equal(tableJson.section, 'table');
  assert.ok(Array.isArray(tableJson.availableSections) && tableJson.availableSections.includes('table'));
  assert.ok(tableJson.availableSections.includes('drawer'));
  assert.match(tableJson.html, /kiln-table/i);
  assert.equal(tableJson.truncated, false);

  // CLI: orders --section drawer
  const drawerCli = spawnSync(process.execPath, [bin, 'template', 'orders', '--section=drawer', '--json'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.equal(drawerCli.status, 0, drawerCli.stderr);
  const drawerJson = JSON.parse(drawerCli.stdout);
  assert.equal(drawerJson.section, 'drawer');
  assert.match(drawerJson.html, /kiln-drawer/i);

  // CLI: missing section fails with availableSections list
  const missingCli = spawnSync(process.execPath, [bin, 'template', 'dashboard', '--section', 'modal', '--json'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.notEqual(missingCli.status, 0);
  const missingOutput = missingCli.stderr + missingCli.stdout;
  assert.match(missingOutput, /Available sections:/i);
  assert.match(missingOutput, /header/i);

  // CLI: --max-chars truncates cleanly and hints --section
  const truncCli = spawnSync(process.execPath, [bin, 'template', 'orders', '--max-chars', '800', '--json'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.equal(truncCli.status, 0, truncCli.stderr);
  const truncJson = JSON.parse(truncCli.stdout);
  assert.equal(truncJson.truncated, true);
  assert.equal(truncJson.maxChars, 800);
  assert.ok(truncJson.html.length <= 800, `Expected truncated html <= 800 chars, got ${truncJson.html.length}`);
  assert.match(truncJson.html, /--section/);

  // MCP: kiln_template with section & missing-section error & maxChars
  const mcpTable = handleRpcMessage({
    jsonrpc: '2.0',
    id: 201,
    method: 'tools/call',
    params: {
      name: 'kiln_template',
      arguments: { query: 'orders', section: 'table' },
    },
  });
  const mcpTableJson = JSON.parse(mcpTable.result.content[0].text);
  assert.equal(mcpTableJson.section, 'table');
  assert.match(mcpTableJson.html, /kiln-table/i);

  const mcpMissing = handleRpcMessage({
    jsonrpc: '2.0',
    id: 202,
    method: 'tools/call',
    params: {
      name: 'kiln_template',
      arguments: { query: 'dashboard', section: 'modal' },
    },
  });
  assert.equal(mcpMissing.result.isError, true);
  assert.match(mcpMissing.result.content[0].text, /Available sections:/i);

  const mcpTrunc = handleRpcMessage({
    jsonrpc: '2.0',
    id: 203,
    method: 'tools/call',
    params: {
      name: 'kiln_template',
      arguments: { query: 'orders', maxChars: 800 },
    },
  });
  const mcpTruncJson = JSON.parse(mcpTrunc.result.content[0].text);
  assert.equal(mcpTruncJson.truncated, true);
  assert.ok(mcpTruncJson.html.length <= 800);
});

test('spec --registry sanitizes local links, keeps 43 variants/non-goals, and TEMPLATE_CATALOG components match public contracts', () => {
  const bin = path.join(repo, 'bin/kiln-ui.mjs');
  const policy = JSON.parse(read('docs/ai/public.json'));
  const publicSet = new Set([...policy.classes, ...policy.attributes]);
  const internalSet = new Set(policy.internal);

  // 1) Direct getRegistryGuide + CLI spec --registry
  const compactReg = getRegistryGuide(repo);
  assert.equal(compactReg.registry, true);
  assert.equal(compactReg.full, false);
  assert.ok(compactReg.content.includes('## Choose Page Skeleton & Host First'));
  assert.ok(compactReg.content.includes('## Component Decision Matrix (What Fits Where)'));
  assert.ok(compactReg.content.includes('## 43 Commonly Confused Variants'));
  assert.ok(compactReg.content.includes('## Capability Boundaries & Explicit Non-Goals'));
  assert.ok(!compactReg.content.includes('## Layout, Navigation & Actions'));
  // Zero local relative markdown links remain in printed registry output
  assert.doesNotMatch(compactReg.content, /\]\((?!https?:\/\/|mailto:)[^)\s]+\)/);

  const fullReg = getRegistryGuide(repo, { full: true });
  assert.equal(fullReg.full, true);
  assert.ok(fullReg.content.includes('## Layout, Navigation & Actions'));
  assert.doesNotMatch(fullReg.content, /\]\((?!https?:\/\/|mailto:)[^)\s]+\)/);

  const cliReg = spawnSync(process.execPath, [bin, 'spec', '--registry', '--max-chars', '1200', '--json'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.equal(cliReg.status, 0, cliReg.stderr);
  const cliRegJson = JSON.parse(cliReg.stdout);
  assert.equal(cliRegJson.registry, true);
  assert.equal(cliRegJson.truncated, true);
  assert.ok(cliRegJson.content.length <= 1200);

  // Reject conflicting flags
  const badConflict = spawnSync(process.execPath, [bin, 'spec', '--registry', 'drawer'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.notEqual(badConflict.status, 0);

  // 2) MCP kiln_spec schema avoids top-level anyOf/oneOf and supports registry: true
  const toolsList = handleRpcMessage({ jsonrpc: '2.0', id: 301, method: 'tools/list' });
  const specTool = toolsList.result.tools.find(t => t.name === 'kiln_spec');
  assert.equal(specTool.inputSchema.anyOf, undefined);
  assert.equal(specTool.inputSchema.oneOf, undefined);

  const mcpReg = handleRpcMessage({
    jsonrpc: '2.0',
    id: 302,
    method: 'tools/call',
    params: { name: 'kiln_spec', arguments: { registry: true } },
  });
  assert.equal(mcpReg.result.isError, false);
  const mcpRegJson = JSON.parse(mcpReg.result.content[0].text);
  assert.equal(mcpRegJson.registry, true);
  assert.ok(mcpRegJson.content.includes('## 43 Commonly Confused Variants'));

  const mcpBothErr = handleRpcMessage({
    jsonrpc: '2.0',
    id: 303,
    method: 'tools/call',
    params: { name: 'kiln_spec', arguments: { registry: true, query: 'drawer' } },
  });
  assert.equal(mcpBothErr.result.isError, true);

  // 3) TEMPLATE_CATALOG components must be 100% public (zero internal) and present in extracted static HTML
  for (const meta of TEMPLATE_CATALOG) {
    const extracted = lookupTemplate(meta.id, { kilnRoot: repo, host: 'web' });
    const detected = new Set([...extracted.detectedClasses, ...extracted.detectedAttributes]);
    for (const token of meta.components) {
      assert.ok(!internalSet.has(token), `${meta.id} components leaked internal token: ${token}`);
      assert.ok(publicSet.has(token), `${meta.id} components contains non-public token: ${token}`);
      assert.ok(detected.has(token), `${meta.id} components token "${token}" missing from extracted static HTML`);
    }
  }

  const tplListCli = spawnSync(process.execPath, [bin, 'template', '--list'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.equal(tplListCli.status, 0, tplListCli.stderr);
  assert.match(tplListCli.stdout, /Components:\s+kiln-/);
});

test('cross-project readiness: --allow-version-mismatch, verify excludes/audit.json, spec umbrella/helper/feedback, exact template maxChars, static rows, and dead-link-free global skills', t => {
  const bin = path.join(repo, 'bin/kiln-ui.mjs');

  // 1) Unified skill files must never escape skills/kiln-ui/ via ../ links, and internal relative targets must exist inside skills/kiln-ui/
  for (const rel of ['skills/kiln-ui/SKILL.md', 'skills/kiln-ui/references/check.md', 'skills/kiln-ui/references/update.md']) {
    const content = read(rel);
    assert.doesNotMatch(content, /\]\(\.\.\//, `${rel} contains ../ link escaping skills/kiln-ui/`);
    for (const [, target] of content.matchAll(/\[[^\]]+\]\((?!https?:\/\/|mailto:|#)([^)\s]+)\)/g)) {
      const resolved = path.resolve(repo, path.dirname(rel), target.split('#')[0]);
      assert.ok(resolved.startsWith(path.join(repo, 'skills/kiln-ui') + path.sep), `${rel} link escapes skill folder: ${target}`);
      assert.ok(fs.existsSync(resolved), `${rel} broken internal skill link: ${target}`);
    }
  }
  assert.ok(read('skills/kiln-ui/SKILL.md').includes('releases/kiln-admin-ui-'), 'SKILL.md must use versioned tarball URL to prevent _npx freeze');

  // 2) spec umbrella headings never dump 100KB; lookupSpec strips local links; --wp-helper & --feedback work
  const wpSearch = lookupSpec('wp-helper', { kilnRoot: repo });
  const wpSearchChars = wpSearch.slices.reduce((n, s) => n + s.content.length, 0);
  assert.ok(wpSearchChars < 12000, `Expected bounded spec slice size, got ${wpSearchChars}`);
  const affixRes = lookupSpec('affix', { kilnRoot: repo });
  for (const r of affixRes.registryRows) {
    assert.doesNotMatch(r.row, /\]\((?!https?:\/\/|mailto:)[^)\s]+\)/);
  }
  for (const s of affixRes.slices) {
    assert.doesNotMatch(s.content, /\]\((?!https?:\/\/|mailto:)[^)\s]+\)/);
  }

  const wpHelperCli = spawnSync(process.execPath, [bin, 'spec', '--wp-helper'], { cwd: repo, encoding: 'utf8', timeout: 5000 });
  assert.equal(wpHelperCli.status, 0, wpHelperCli.stderr);
  assert.match(wpHelperCli.stdout, /final class Kiln_UI_Helper/);

  const feedbackMcp = handleRpcMessage({
    jsonrpc: '2.0',
    id: 401,
    method: 'tools/call',
    params: { name: 'kiln_spec', arguments: { feedback: true } },
  });
  assert.equal(feedbackMcp.result.isError, false);
  assert.match(JSON.parse(feedbackMcp.result.content[0].text).content, /GAP-/);

  // Conflict flags fail cleanly in both CLI and MCP
  assert.notEqual(spawnSync(process.execPath, [bin, 'spec', '--list', 'drawer'], { cwd: repo, encoding: 'utf8' }).status, 0);
  assert.notEqual(spawnSync(process.execPath, [bin, 'spec', 'drawer', '--max-slices=abc'], { cwd: repo, encoding: 'utf8' }).status, 0);
  assert.notEqual(spawnSync(process.execPath, [bin, 'template', '--list', 'orders'], { cwd: repo, encoding: 'utf8' }).status, 0);
  assert.equal(handleRpcMessage({ jsonrpc: '2.0', id: 402, method: 'tools/call', params: { name: 'kiln_spec', arguments: { query: 'drawer', full: true } } }).result.isError, true);
  assert.equal(handleRpcMessage({ jsonrpc: '2.0', id: 403, method: 'tools/call', params: { name: 'kiln_template', arguments: { list: true, query: 'orders' } } }).result.isError, true);

  // 3) template --max-chars never exceeds budget by +1 newline, and previously empty-tbody templates ship static rows + popconfirm
  const exactCap = lookupTemplate('workbench', { kilnRoot: repo, skeletonOnly: true, section: 'header', maxChars: 1329 });
  assert.ok(exactCap.html.length <= 1329, `Expected html.length <= 1329, got ${exactCap.html.length}`);
  for (const id of ['products', 'list-page', 'refunds', 'entry-states']) {
    const skel = lookupTemplate(id, { kilnRoot: repo, skeletonOnly: true });
    assert.match(skel.html, /<tr\b/i, `${id} skeleton should contain a static sample <tr>`);
  }
  const prdSkel = lookupTemplate('products', { kilnRoot: repo, skeletonOnly: true });
  assert.match(prdSkel.html, /data-kiln-popconfirm=/);

  // 4) CLI verify bad path returns exit 2 + JSON; verify honors .kiln/audit.json & --exclude; audit --allow-version-mismatch scans older installs
  const badVerify = spawnSync(process.execPath, [bin, 'verify', '/nonexistent-kiln-verify-dir', '--json'], { cwd: repo, encoding: 'utf8' });
  assert.equal(badVerify.status, 2);
  assert.equal(JSON.parse(badVerify.stdout).passed, false);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-cross-ver-'));
  t.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));
  const assetsDir = path.join(tmpDir, 'assets/kiln-ui');
  fs.cpSync(dist, assetsDir, { recursive: true });
  // Simulate an older project install version in manifest.json while keeping asset hashes valid
  const oldManifestPath = path.join(assetsDir, 'manifest.json');
  const oldManifest = JSON.parse(fs.readFileSync(oldManifestPath, 'utf8'));
  oldManifest.version = '2.4.0';
  oldManifest.buildId = '0'.repeat(64);
  fs.writeFileSync(oldManifestPath, JSON.stringify(oldManifest, null, 2));

  fs.mkdirSync(path.join(tmpDir, 'admin'), { recursive: true });
  fs.mkdirSync(path.join(tmpDir, 'public'), { recursive: true });
  fs.mkdirSync(path.join(tmpDir, '.kiln'), { recursive: true });
  fs.writeFileSync(path.join(tmpDir, '.kiln/audit.json'), JSON.stringify({ exclude: ['public'] }));
  fs.writeFileSync(path.join(tmpDir, 'public/landing.html'), '<!doctype html><html><body><h1>Public marketing page</h1><button>Buy</button></body></html>');
  fs.writeFileSync(path.join(tmpDir, 'admin/dirty.html'), '<div class="kiln-admin"><div class="flex items-center"><button>Bare</button></div></div>');

  // Default strict audit skips on version mismatch (exit 2 uncovered), whereas --allow-version-mismatch scans & catches findings
  const defaultMismatch = auditPlugin(path.join(tmpDir, 'admin'), { host: 'web', assets: assetsDir, strict: true });
  assert.equal(defaultMismatch.status, 'uncovered');
  assert.equal(defaultMismatch.scannedFiles, 0);

  const allowedMismatch = auditPlugin(path.join(tmpDir, 'admin'), { host: 'web', assets: assetsDir, allowVersionMismatch: true, strict: true });
  assert.equal(allowedMismatch.identity.versionMismatch, true);
  assert.equal(allowedMismatch.scannedFiles, 1);
  assert.ok(allowedMismatch.findings.some(f => f.rule === 'utility-css-drift' || f.rule === 'bare-native-control'));

  // verify on tmpDir excludes public/landing.html via .kiln/audit.json and scans only admin/dirty.html
  const verifyWithConfig = spawnSync(process.execPath, [bin, 'verify', tmpDir, '--json'], { cwd: repo, encoding: 'utf8' });
  const verifyJson = JSON.parse(verifyWithConfig.stdout);
  assert.equal(verifyJson.scannedFiles, 1);

  // verify exits 2 when all files are excluded (0 matching files scanned)
  const verifyZeroFiles = spawnSync(process.execPath, [bin, 'verify', tmpDir, '--exclude', 'admin', '--json'], { cwd: repo, encoding: 'utf8' });
  assert.equal(verifyZeroFiles.status, 2);
  assert.match(JSON.parse(verifyZeroFiles.stdout).error, /No matching source files/i);

  // Positional queries for "feedback" and "private-styles" return useful slices
  assert.ok(lookupSpec('feedback', { kilnRoot: repo }).slices.length >= 1);
  assert.match(lookupSpec('private-styles', { kilnRoot: repo }).slices[0].content, /GAP-/);
});
