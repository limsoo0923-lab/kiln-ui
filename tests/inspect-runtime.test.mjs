import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildProbeScript, inspectRuntime } from '../scripts/inspect-runtime.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const cliPath = path.join(rootDir, 'bin/kiln-ui.mjs');

function findChromeAvailable() {
  const candidates = [
    process.env.CHROME_BIN,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].filter(Boolean);
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  for (const name of ['google-chrome', 'chromium', 'chromium-browser']) {
    const res = spawnSync('which', [name], { encoding: 'utf8' });
    if (res.status === 0 && res.stdout.trim()) return res.stdout.trim();
  }
  return null;
}

const CLEAN_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Clean Kiln Page</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/dist/css/kiln-ui.min.css">
</head>
<body class="kiln-standalone">
  <div class="kiln-admin">
    <div class="kiln-shell">
      <div class="kiln-page-header">
        <div>
          <h1 class="kiln-page-title">Orders</h1>
          <p class="kiln-page-subtitle">Clean baseline fixture</p>
        </div>
        <div class="kiln-page-actions">
          <button type="button" class="kiln-btn kiln-btn--primary">
            <svg class="kiln-icon" aria-hidden="true"><use href="/dist/icons/kiln-ui.svg#plus"></use></svg>
            New Order
          </button>
        </div>
      </div>
      <div class="kiln-card">
        <div class="kiln-card__body">
          <p class="kiln-muted">Everything uses official Kiln UI tokens and components.</p>
        </div>
      </div>
    </div>
  </div>
  <script src="/dist/js/kiln-ui.min.js"></script>
</body>
</html>`;

const DIRTY_HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Dirty AI Drift Page</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="/dist/css/kiln-ui.min.css">
  <style>
    .kiln-card { border-radius: 20px; }
    .fake-card {
      background: #ffffff;
      border: 1px solid #d1d5db;
      border-radius: 12px;
      padding: 16px;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
    }
    .wide-overflow {
      width: 1800px;
      height: 12px;
    }
  </style>
</head>
<body class="kiln-standalone">
  <div class="kiln-admin">
    <div class="kiln-shell">
      <div class="kiln-card">
        <div class="kiln-card__body">
          <div class="flex items-center gap-4 p-4 bg-white rounded-lg">Tailwind leak</div>
          <div class="fake-card">Self-made container</div>
          <button type="button">Bare button</button>
          <div style="padding: 16px; color: #333333;">Inline layout</div>
          <svg width="20" height="20" viewBox="0 0 24 24"><path d="M5 12h14"/></svg>
          <svg class="kiln-icon" aria-hidden="true"><use href="/dist/icons/kiln-ui.svg#does-not-exist"></use></svg>
        </div>
      </div>
    </div>
  </div>
  <div class="wide-overflow"></div>
  <script src="/dist/js/kiln-ui.min.js"></script>
</body>
</html>`;

function startFixtureServer() {
  const mime = {
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.svg': 'image/svg+xml',
  };
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      if (reqUrl.pathname === '/clean') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(CLEAN_HTML);
        return;
      }
      if (reqUrl.pathname === '/dirty') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(DIRTY_HTML);
        return;
      }
      if (reqUrl.pathname.startsWith('/dist/')) {
        const file = path.normalize(path.join(rootDir, reqUrl.pathname));
        if (file.startsWith(path.join(rootDir, 'dist')) && fs.existsSync(file) && fs.statSync(file).isFile()) {
          res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
          fs.createReadStream(file).pipe(res);
          return;
        }
      }
      res.writeHead(404);
      res.end('Not found');
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('buildProbeScript and CLI --print-probe emit valid JS IIFE', () => {
  const probe = buildProbeScript({ host: 'wp', lang: 'zh' });
  assert.doesNotThrow(() => new Function(`return (${probe});`));
  assert.ok(probe.includes('"host":"wp"'));
  assert.ok(probe.includes('"lang":"zh"'));

  const res = spawnSync(process.execPath, [cliPath, 'inspect', '--print-probe', '--host', 'web'], { encoding: 'utf8' });
  assert.equal(res.status, 0, res.stderr);
  assert.doesNotThrow(() => new Function(`return (${res.stdout.trim()});`));
});

test('inspect CLI rejects invalid arguments and unsupported URL protocols with exit code 2', () => {
  const missing = spawnSync(process.execPath, [cliPath, 'inspect', '--json'], { encoding: 'utf8' });
  assert.equal(missing.status, 2);
  assert.equal(JSON.parse(missing.stdout).status, 'error');

  const badProto = spawnSync(process.execPath, [cliPath, 'inspect', 'ftp://example.com', '--json'], { encoding: 'utf8' });
  assert.equal(badProto.status, 2);
  assert.equal(JSON.parse(badProto.stdout).status, 'error');

  const badHost = spawnSync(process.execPath, [cliPath, 'inspect', 'http://127.0.0.1:9', '--host', 'invalid', '--json'], { encoding: 'utf8' });
  assert.equal(badHost.status, 2);
  assert.equal(JSON.parse(badHost.stdout).status, 'error');
});

test('inspectRuntime passes clean Kiln page at 100 with screenshots and catches all drift types on dirty page', { skip: !findChromeAvailable() }, async (t) => {
  const { server, baseUrl } = await startFixtureServer();
  const shotDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-inspect-shots-'));
  t.after(() => {
    server.close();
    fs.rmSync(shotDir, { recursive: true, force: true });
  });

  const cleanReport = await inspectRuntime([`${baseUrl}/clean`], {
    host: 'web',
    strict: true,
    lang: 'en',
    waitMs: 150,
    screenshotsDir: shotDir,
  });
  assert.equal(cleanReport.status, 'pass', JSON.stringify(cleanReport.pages[0]?.findings, null, 2));
  assert.equal(cleanReport.score, 100);
  assert.equal(cleanReport.passed, true);
  assert.ok(fs.existsSync(cleanReport.pages[0].screenshots.desktop));
  assert.ok(fs.existsSync(cleanReport.pages[0].screenshots.mobile));
  assert.ok(fs.statSync(cleanReport.pages[0].screenshots.desktop).size > 1000);
  assert.ok(fs.statSync(cleanReport.pages[0].screenshots.mobile).size > 1000);

  const dirtyReport = await inspectRuntime([`${baseUrl}/dirty`], {
    host: 'web',
    strict: true,
    lang: 'en',
    waitMs: 150,
  });
  assert.equal(dirtyReport.passed, false);
  const rules = new Set(dirtyReport.pages[0].findings.map((f) => f.rule));
  for (const expected of [
    'foreign-kiln-override',
    'runtime-utility-classes',
    'rogue-self-styled-element',
    'rogue-native-control',
    'runtime-inline-layout-style',
    'inline-svg-icon-runtime',
    'broken-svg-sprite',
    'horizontal-overflow',
  ]) {
    assert.ok(rules.has(expected), `Missing rule "${expected}" in ${JSON.stringify([...rules])}\nFindings: ${JSON.stringify(dirtyReport.pages[0].findings, null, 2)}`);
  }
});
