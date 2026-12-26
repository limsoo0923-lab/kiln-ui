#!/usr/bin/env node
/**
 * Zero-dependency real Chromium smoke test via native Chrome DevTools Protocol (CDP).
 * Requires Node.js 22+ (native fetch + WebSocket) and a local Chrome/Chromium binary.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const strictMode = process.argv.includes('--strict');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8',
};

const VIRTUAL_PAGES = {
  '/__smoke__/esm-full.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Kiln UI ESM Full Smoke</title>
  <link rel="stylesheet" href="/dist/css/kiln-ui.min.css">
</head>
<body>
  <div class="kiln-admin">
    <div class="kiln-shell">
      <h1>ESM Full Smoke</h1>
    </div>
  </div>
  <script type="module">
    import KilnUI, { toast, modal, aiStage, aiStream, watermark, countUp } from '/dist/esm/kiln-ui.mjs';
    KilnUI.configure({ spriteUrl: '/dist/icons/kiln-ui.svg' });
    const handle = toast.show('ESM Full Ready', { type: 'success' });
    const toastEl = document.querySelector('.kiln-portal .kiln-toast');
    window.__esmSmoke = {
      ok: Boolean(
        KilnUI &&
        KilnUI.__kilnLoaded === true &&
        KilnUI.version === ${JSON.stringify(pkg.version)} &&
        typeof toast?.show === 'function' &&
        typeof modal?.open === 'function' &&
        typeof aiStage?.mount === 'function' &&
        typeof aiStream === 'function' &&
        typeof watermark?.mount === 'function' &&
        typeof countUp === 'function' &&
        handle &&
        toastEl
      ),
      version: KilnUI?.version || '',
      hasToast: Boolean(toastEl),
    };
  </script>
</body>
</html>`,
  '/__smoke__/compat-edge.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Kiln UI Compat Edge Smoke</title>
  <link rel="stylesheet" href="/dist/css/kiln-ui.min.css">
</head>
<body class="kiln-standalone">
  <div class="kiln-admin" id="root-a" style="min-height: 2000px;">
    <div class="kiln-shell">
      <h1>Compat Edge Smoke</h1>
      <div style="height: 360px"></div>
      <div class="kiln-popover" data-kiln-popover id="edge-pop" style="margin-left: 260px;">
        <button type="button" class="kiln-btn kiln-btn--secondary" data-kiln-popover-trigger id="edge-pop-btn">Open Pop</button>
        <div class="kiln-popover__panel" data-kiln-popover-panel hidden>
          <p class="kiln-popover__title">Right-edge Popover</p>
          <p class="kiln-popover__desc">Should clamp inside narrow 360px viewport.</p>
        </div>
      </div>
      <div id="edge-stage" style="width: 300px; height: 180px;"></div>
      <div class="kiln-modal" id="edge-modal" data-kiln-modal>
        <div class="kiln-modal__dialog" role="dialog" aria-modal="true" aria-label="Edge Modal">
          <div class="kiln-modal__body"><p>Nested modal</p></div>
        </div>
      </div>
      <div class="kiln-command" id="edge-cmd" data-kiln-command="default" aria-hidden="true" hidden>
        <div class="kiln-command__panel">
          <div class="kiln-command__head">
            <input class="kiln-command__input" type="search" data-kiln-command-input aria-label="Search">
          </div>
          <div class="kiln-command__list">
            <button type="button" class="kiln-command__item" data-value="a">Alpha</button>
          </div>
        </div>
      </div>
    </div>
  </div>
  <div class="kiln-admin" id="root-b">
    <div class="kiln-shell">
      <div class="kiln-modal" id="edge-modal-b" data-kiln-modal>
        <div class="kiln-modal__dialog" role="dialog" aria-modal="true" aria-label="Root B Modal">
          <div class="kiln-modal__body"><p>Root B modal</p></div>
        </div>
      </div>
    </div>
  </div>
  <script src="/dist/js/kiln-ui.min.js"></script>
  <script>
    KilnUI.configure({ spriteUrl: '/dist/icons/kiln-ui.svg' });
    window.__runCompatEdge = async () => {
      const rootA = document.getElementById('root-a');
      const rootB = document.getElementById('root-b');
      // 1) Nested scroll lock + scrollY restoration
      window.scrollTo(0, 320);
      await new Promise(r => requestAnimationFrame(r));
      const beforeY = Math.round(window.scrollY);
      KilnUI.modal.open('edge-modal', null, rootA);
      KilnUI.command.open('edge-cmd');
      KilnUI.loading.show({ root: rootA, text: 'Saving...' });
      const lockedAll = document.documentElement.classList.contains('kiln-modal-open');
      KilnUI.loading.hide(true);
      const lockedAfterLoad = document.documentElement.classList.contains('kiln-modal-open');
      KilnUI.command.close();
      const lockedAfterCmd = document.documentElement.classList.contains('kiln-modal-open');
      KilnUI.modal.close();
      await new Promise(r => requestAnimationFrame(r));
      const unlocked = !document.documentElement.classList.contains('kiln-modal-open');
      const restoredY = Math.round(window.scrollY);

      // 2) Right-edge Popover clamp in narrow viewport (360px)
      const popBtn = document.getElementById('edge-pop-btn');
      const popPanel = document.querySelector('#edge-pop .kiln-popover__panel');
      popBtn.click();
      await new Promise(r => requestAnimationFrame(r));
      const pr = popPanel.getBoundingClientRect();
      const popInBounds = pr.left >= 0 && pr.right <= window.innerWidth + 1 && pr.top >= 0 && pr.bottom <= window.innerHeight + 1;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

      // 3) aiStage webglcontextlost fallback check
      const stageBox = document.getElementById('edge-stage');
      const ctrl = KilnUI.aiStage.mount(stageBox, { title: 'Test Stage' });
      const canvas = ctrl.element.querySelector('canvas');
      if (canvas) {
        canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
      }
      const stageFallbackOk = ctrl.isFallback === true && Boolean(ctrl.element.querySelector('.kiln-ai-stage__fallback'));
      ctrl.destroy();

      // 4) Multi-root destroy isolation
      KilnUI.modal.open('edge-modal-b', null, rootB);
      KilnUI.destroy(rootA);
      const rootBAlive = KilnUI.modal.getActive()?.id === 'edge-modal-b';
      KilnUI.modal.close();
      const finalUnlocked = !document.documentElement.classList.contains('kiln-modal-open');

      return {
        ok: lockedAll && lockedAfterLoad && lockedAfterCmd && unlocked && restoredY === beforeY && popInBounds && stageFallbackOk && rootBAlive && finalUnlocked,
        beforeY,
        restoredY,
        popBounds: { left: Math.round(pr.left), right: Math.round(pr.right), vw: window.innerWidth, top: Math.round(pr.top), bottom: Math.round(pr.bottom), vh: window.innerHeight },
        stageFallbackOk,
        rootBAlive,
        finalUnlocked,
        version: KilnUI.version,
        hasToast: true,
      };
    };
  </script>
</body>
</html>`,
  '/__smoke__/esm-core.html': `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Kiln UI ESM Core Smoke</title>
  <link rel="stylesheet" href="/dist/css/kiln-ui.min.css">
</head>
<body>
  <div class="kiln-admin">
    <div class="kiln-shell">
      <h1>ESM Core Smoke</h1>
    </div>
  </div>
  <script type="module">
    import KilnUI, { toast, modal } from '/dist/esm/kiln-ui-core.mjs';
    KilnUI.configure({ spriteUrl: '/dist/icons/kiln-ui.svg' });
    const handle = toast.show('ESM Core Ready', { type: 'info' });
    const toastEl = document.querySelector('.kiln-portal .kiln-toast');
    window.__esmSmoke = {
      ok: Boolean(
        KilnUI &&
        KilnUI.__kilnLoaded === true &&
        KilnUI.version === ${JSON.stringify(pkg.version)} &&
        typeof toast?.show === 'function' &&
        typeof modal?.open === 'function' &&
        KilnUI.aiStage === undefined &&
        KilnUI.aiStream === undefined &&
        KilnUI.watermark === undefined &&
        KilnUI.countUp === undefined &&
        handle &&
        toastEl
      ),
      version: KilnUI?.version || '',
      hasToast: Boolean(toastEl),
      optionalKeys: ['aiStage', 'aiStream', 'watermark', 'countUp'].filter((k) => k in KilnUI),
    };
  </script>
</body>
</html>`,
};

function findChromeBinary() {
  const envBin = process.env.CHROME_BIN;
  if (envBin && fs.existsSync(envBin)) return envBin;

  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ];
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }

  for (const name of ['google-chrome', 'chromium', 'chromium-browser']) {
    const res = spawnSync('which', [name], { encoding: 'utf8' });
    if (res.status === 0 && res.stdout.trim()) return res.stdout.trim();
  }
  return null;
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(reqUrl.pathname);

      if (Object.hasOwn(VIRTUAL_PAGES, pathname)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(VIRTUAL_PAGES[pathname]);
        return;
      }

      const relPath = pathname === '/' ? '/index.html' : pathname;
      const safePath = path.normalize(path.join(rootDir, relPath));
      if (!safePath.startsWith(rootDir)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      let target = safePath;
      if (fs.existsSync(target) && fs.statSync(target).isDirectory()) {
        target = path.join(target, 'index.html');
      }
      if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }

      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(target).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function launchChrome(chromeBin, userDataDir) {
  return new Promise((resolve, reject) => {
    const args = [
      '--headless=new',
      '--remote-debugging-port=0',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu',
      '--disable-background-networking',
      ...(process.env.CI || process.platform === 'linux' ? ['--no-sandbox', '--disable-dev-shm-usage'] : []),
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ];
    const proc = spawn(chromeBin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        proc.kill('SIGKILL');
        reject(new Error(`Timed out waiting for Chrome DevTools endpoint.\n${stderr}`));
      }
    }, 15000);

    proc.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(err);
      }
    });

    proc.on('exit', (code, signal) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        reject(new Error(`Chrome exited early (code=${code}, signal=${signal}).\n${stderr}`));
      }
    });

    proc.stderr.setEncoding('utf8');
    proc.stderr.on('data', (chunk) => {
      stderr += chunk;
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m && !settled) {
        settled = true;
        clearTimeout(timer);
        const wsUrl = new URL(m[1]);
        resolve({ proc, port: wsUrl.port });
      }
    });
  });
}

async function getPageWsUrl(debugPort) {
  const listUrl = `http://127.0.0.1:${debugPort}/json/list`;
  for (let i = 0; i < 30; i += 1) {
    try {
      const res = await fetch(listUrl);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {
      // retry briefly
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Could not obtain Chrome page WebSocket URL');
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Map();
    this.ws = null;
  }

  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.addEventListener('open', () => resolve(), { once: true });
      ws.addEventListener('error', (err) => reject(err?.error || new Error('CDP WebSocket error')), { once: true });
      ws.addEventListener('message', (event) => {
        const msg = JSON.parse(String(event.data));
        if (msg.id) {
          const entry = this.pending.get(msg.id);
          if (!entry) return;
          this.pending.delete(msg.id);
          if (msg.error) entry.reject(new Error(`${msg.error.message} (${JSON.stringify(msg.error.data || '')})`));
          else entry.resolve(msg.result);
          return;
        }
        if (msg.method) {
          const fns = this.listeners.get(msg.method);
          if (fns) {
            for (const fn of [...fns]) fn(msg.params);
          }
        }
      });
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method).add(fn);
    return () => this.listeners.get(method)?.delete(fn);
  }

  send(method, params = {}, timeoutMs = 15000) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, timeoutMs);
      this.pending.set(id, {
        resolve: (val) => {
          clearTimeout(timer);
          resolve(val);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        },
      });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async eval(expression, awaitPromise = true) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise,
    });
    if (res.exceptionDetails) {
      const desc = res.exceptionDetails.exception?.description || res.exceptionDetails.text;
      throw new Error(`Page eval error: ${desc}`);
    }
    return res.result?.value;
  }

  close() {
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
  }
}

async function waitForPageLoad(cdp, url) {
  let loadResolve;
  const loaded = new Promise((resolve) => {
    loadResolve = resolve;
  });
  const offLoad = cdp.on('Page.loadEventFired', () => loadResolve());
  await cdp.send('Page.navigate', { url });
  await Promise.race([
    loaded,
    new Promise((_, reject) => setTimeout(() => reject(new Error(`Load timeout: ${url}`)), 15000)),
  ]);
  offLoad();
  await cdp.eval('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');
}

async function setViewport(cdp, width, height, mobile = false) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile,
  });
  await cdp.eval('new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))');
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function run() {
  const chromeBin = findChromeBinary();
  if (!chromeBin) {
    const msg = '[smoke-browser] No local Chrome/Chromium binary found (set CHROME_BIN to override).';
    if (strictMode) {
      console.error(msg);
      process.exit(1);
    }
    console.log(`${msg} Skipping.`);
    return;
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kiln-smoke-'));
  let server = null;
  let chromeProc = null;
  let cdp = null;

  try {
    const srv = await startStaticServer();
    server = srv.server;
    const { baseUrl } = srv;

    const launched = await launchChrome(chromeBin, userDataDir);
    chromeProc = launched.proc;

    const wsUrl = await getPageWsUrl(launched.port);
    cdp = new CdpClient(wsUrl);
    await cdp.connect();

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Log.enable');

    let pageErrors = [];
    let failedRequests = [];
    let responses = [];

    const resetCollectors = () => {
      pageErrors = [];
      failedRequests = [];
      responses = [];
    };

    cdp.on('Runtime.exceptionThrown', (params) => {
      const desc = params.exceptionDetails?.exception?.description || params.exceptionDetails?.text || 'Uncaught exception';
      pageErrors.push(desc);
    });
    cdp.on('Network.responseReceived', (params) => {
      const url = params.response?.url || '';
      const status = params.response?.status || 0;
      responses.push({ url, status });
      if (status >= 400 && url.startsWith(baseUrl) && !url.endsWith('/favicon.ico')) {
        failedRequests.push(`${status} ${url}`);
      }
    });

    const dispatchKey = async (key, code, vk) => {
      await cdp.send('Input.dispatchKeyEvent', {
        type: 'keyDown',
        key,
        code,
        windowsVirtualKeyCode: vk,
        nativeVirtualKeyCode: vk,
      });
      await cdp.send('Input.dispatchKeyEvent', {
        type: 'keyUp',
        key,
        code,
        windowsVirtualKeyCode: vk,
        nativeVirtualKeyCode: vk,
      });
    };

    const waitFrames = (ms = 60) => cdp.eval(`new Promise(r => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), ${ms}))`);

    const pagesToCheck = [
      { path: '/index.html', expectLang: 'en', requireKiln: false, requireSprite: false },
      { path: '/zh/index.html', expectLang: 'zh-CN', expectCjk: true, requireKiln: false, requireSprite: false },
      { path: '/docs.html', expectLang: 'en', requireKiln: true, requireSprite: true, check: 'docs-widgets' },
      { path: '/zh/docs.html', expectLang: 'zh-CN', expectCjk: true, requireKiln: true, requireSprite: true },
      { path: '/docs/templates/dashboard.html', expectLang: 'en', noCjk: true, requireKiln: true, requireSprite: true, check: 'wp-shell' },
      { path: '/docs/templates/products.html', expectLang: 'en', noCjk: true, requireKiln: true, requireSprite: true },
      { path: '/docs/templates/workbench.html', expectLang: 'en', noCjk: true, requireKiln: true, requireSprite: true },
      { path: '/docs/templates/categories.html', expectLang: 'en', noCjk: true, requireKiln: true, requireSprite: true },
      { path: '/docs/templates/list-page.html', expectLang: 'en', noCjk: true, requireKiln: true, requireSprite: true, check: 'list-interactions' },
      { path: '/docs/templates/detail-drawer.html', expectLang: 'en', noCjk: true, requireKiln: true, requireSprite: true, check: 'drawer-focus' },
      { path: '/docs/templates/refunds.html', expectLang: 'en', noCjk: true, requireKiln: true, requireSprite: true },
      { path: '/docs/templates/compare.html', expectLang: 'en', noCjk: true, requireKiln: true, requireSprite: true },
      { path: '/docs/templates/marketing.html', expectLang: 'en', noCjk: true, requireKiln: true, requireSprite: true },
      { path: '/docs/templates/finance.html', expectLang: 'en', noCjk: true, requireKiln: true, requireSprite: true },
      { path: '/docs/templates/settings-page.html', expectLang: 'en', noCjk: true, requireKiln: true, requireSprite: true, check: 'save-bar' },
      { path: '/docs/templates/entry-states.html', expectLang: 'en', noCjk: true, requireKiln: true, requireSprite: true },
    ];

    for (const spec of pagesToCheck) {
      resetCollectors();
      await setViewport(cdp, 1280, 800, false);
      await waitForPageLoad(cdp, `${baseUrl}${spec.path}`);

      const desktop = await cdp.eval(`({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
        kilnVersion: window.KilnUI?.version || null,
        lang: document.documentElement.lang || '',
        hasCjk: /[\\u4e00-\\u9fff]/.test(document.body?.innerText || ''),
        sidebarHasCjk: /[\\u4e00-\\u9fff]/.test(document.getElementById('docs-sidebar')?.innerText || ''),
      })`);
      assert(pageErrors.length === 0, `${spec.path} desktop JS errors: ${pageErrors.join(' | ')}`);
      assert(failedRequests.length === 0, `${spec.path} failed requests: ${failedRequests.join(' | ')}`);
      assert(
        desktop.scrollWidth <= desktop.clientWidth + 1,
        `${spec.path} desktop 1280px overflow: scrollWidth=${desktop.scrollWidth} > clientWidth=${desktop.clientWidth}`,
      );
      if (spec.requireKiln) {
        assert(
          desktop.kilnVersion === pkg.version,
          `${spec.path} expected KilnUI.version=${pkg.version}, got ${desktop.kilnVersion}`,
        );
      }
      if (spec.expectLang) {
        assert(desktop.lang === spec.expectLang, `${spec.path} expected lang="${spec.expectLang}", got "${desktop.lang}"`);
      }
      if (spec.noCjk) {
        assert(desktop.hasCjk === false, `${spec.path} rendered unexpected CJK text in English-only template`);
      }
      if (spec.expectCjk) {
        assert(desktop.hasCjk === true, `${spec.path} expected localized Chinese text`);
      }
      if (spec.requireSprite) {
        const spriteOk = responses.some((r) => r.url.includes('kiln-ui.svg') && r.status === 200);
        assert(spriteOk, `${spec.path} expected kiln-ui.svg HTTP 200`);
      }

      let checkNote = '';
      if (spec.check === 'docs-widgets') {
        await cdp.eval(`location.hash = '#select'`);
        await waitFrames(100);
        const lbBefore = await cdp.eval(`(() => {
          const sel = document.getElementById('demo-listbox-live');
          const trigger = sel?.closest('.kiln-listbox')?.querySelector('.kiln-listbox__trigger')
            || sel?.parentElement?.querySelector('.kiln-listbox__trigger');
          if (!sel || !trigger) return null;
          trigger.scrollIntoView({ block: 'center' });
          trigger.focus();
          trigger.click();
          return { before: sel.value, menuId: trigger.getAttribute('aria-controls') };
        })()`);
        assert(lbBefore && lbBefore.menuId, `${spec.path} listbox trigger not found`);
        await waitFrames(80);
        const lbOpen = await cdp.eval(`(() => {
          const menu = document.getElementById(${JSON.stringify(lbBefore.menuId)});
          return Boolean(menu && !menu.hidden && menu.classList.contains('is-open'));
        })()`);
        assert(lbOpen, `${spec.path} listbox menu did not open (${JSON.stringify(lbBefore)})`);
        await dispatchKey('ArrowDown', 'ArrowDown', 40);
        await waitFrames(40);
        await dispatchKey('Enter', 'Enter', 13);
        await waitFrames(80);
        const lbAfter = await cdp.eval(`(() => {
          const sel = document.getElementById('demo-listbox-live');
          const menu = document.getElementById(${JSON.stringify(lbBefore.menuId)});
          return {
            after: sel?.value ?? '',
            menuClosed: !menu || menu.hidden || !menu.classList.contains('is-open'),
          };
        })()`);
        assert(lbAfter.after !== lbBefore.before, `${spec.path} listbox ArrowDown+Enter did not change value (stayed "${lbBefore.before}")`);
        assert(lbAfter.menuClosed, `${spec.path} listbox menu stayed open after Enter`);

        await cdp.eval(`location.hash = '#date-range'`);
        await waitFrames(100);
        const drTriggerOk = await cdp.eval(`(() => {
          const wrap = [...document.querySelectorAll('[data-kiln-date-range]')].find((el) => el.getBoundingClientRect().width > 0);
          const trigger = wrap?.querySelector('.kiln-date-range__trigger');
          if (!wrap || !trigger) return false;
          wrap.setAttribute('data-smoke-dr', '1');
          trigger.scrollIntoView({ block: 'center' });
          trigger.click();
          return true;
        })()`);
        assert(drTriggerOk, `${spec.path} visible date-range trigger not found`);
        await waitFrames(80);
        const drOpen = await cdp.eval(`(() => {
          const presets = document.querySelectorAll('.kiln-portal .kiln-date-range__preset');
          return { ok: presets.length >= 2, presetCount: presets.length };
        })()`);
        assert(drOpen.ok, `${spec.path} date-range popover presets did not render (${drOpen.presetCount || 0})`);
        await cdp.eval(`(() => {
          const presets = document.querySelectorAll('.kiln-portal .kiln-date-range__preset');
          presets[1].click();
        })()`);
        await waitFrames(60);
        const drFilled = await cdp.eval(`(() => {
          const wrap = document.querySelector('[data-kiln-date-range][data-smoke-dr="1"]');
          const hiddens = [...wrap.querySelectorAll('input[type="hidden"]')].map((i) => i.value);
          return { values: hiddens, hasValue: hiddens.some(Boolean) };
        })()`);
        assert(drFilled.hasValue, `${spec.path} date-range preset did not populate hidden inputs`);
        await cdp.eval(`(() => {
          const wrap = document.querySelector('[data-kiln-date-range][data-smoke-dr="1"]');
          wrap?.querySelector('.kiln-date-range__clear')?.click();
        })()`);
        await waitFrames(50);
        const drCleared = await cdp.eval(`(() => {
          const wrap = document.querySelector('[data-kiln-date-range][data-smoke-dr="1"]');
          const hiddens = [...wrap.querySelectorAll('input[type="hidden"]')].map((i) => i.value);
          return { values: hiddens, allEmpty: hiddens.every((v) => !v) };
        })()`);
        assert(drCleared.allEmpty, `${spec.path} date-range clear did not empty inputs: ${JSON.stringify(drCleared.values)}`);
        checkNote = ', listbox+dateRange';
      } else if (spec.check === 'wp-shell') {
        const wpOn = await cdp.eval(`(() => {
          const btn = document.querySelector('button[data-host-mode="wp"]');
          if (!btn) return null;
          btn.click();
          const wpCss = [...document.querySelectorAll('link[rel="stylesheet"]')].find((l) => (l.getAttribute('href') || '').includes('kiln-ui-wp'));
          return {
            hasWpSim: document.body.classList.contains('wp-sim'),
            wpCssActive: Boolean(wpCss && wpCss.disabled === false),
            scrollWidth: document.documentElement.scrollWidth,
            clientWidth: document.documentElement.clientWidth,
          };
        })()`);
        assert(wpOn && wpOn.hasWpSim && wpOn.wpCssActive, `${spec.path} WP shell switch failed: ${JSON.stringify(wpOn)}`);
        assert(wpOn.scrollWidth <= wpOn.clientWidth + 1, `${spec.path} WP shell 1280px overflow: ${wpOn.scrollWidth}/${wpOn.clientWidth}`);
        await setViewport(cdp, 390, 844, true);
        const wpMob = await cdp.eval(`({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth })`);
        assert(wpMob.scrollWidth <= wpMob.clientWidth + 1, `${spec.path} WP shell 390px overflow: ${wpMob.scrollWidth}/${wpMob.clientWidth}`);
        await cdp.eval(`document.querySelector('button[data-host-mode="modern"]')?.click()`);
        await setViewport(cdp, 1280, 800, false);
        checkNote = ', wpShell';
      } else if (spec.check === 'list-interactions') {
        const tabSelected = await cdp.eval(`(() => {
          const btn = document.querySelector('.kiln-card__tab[data-value="unshipped"]');
          if (!btn) return null;
          btn.click();
          return btn.getAttribute('aria-selected');
        })()`);
        assert(tabSelected === 'true', `${spec.path} tab click did not set aria-selected="true" (got ${tabSelected})`);

        const toastOk = await cdp.eval(`(() => {
          window.KilnUI.toast.show('Browser Smoke', { type: 'success' });
          const el = document.querySelector('.kiln-portal .kiln-toast');
          if (!el) return false;
          const style = window.getComputedStyle(el);
          return style.visibility !== 'hidden' && style.display !== 'none';
        })()`);
        assert(toastOk === true, `${spec.path} toast did not render visibly inside .kiln-portal`);

        const confirmOpened = await cdp.eval(`(() => {
          window.KilnUI.confirm({ title: 'Smoke Confirm', danger: true }, document.activeElement);
          const modal = document.querySelector('.kiln-portal .kiln-modal');
          return Boolean(modal && modal.getAttribute('aria-hidden') === 'false');
        })()`);
        assert(confirmOpened === true, `${spec.path} danger confirm modal did not open`);

        await dispatchKey('Escape', 'Escape', 27);
        await waitFrames(80);

        const confirmClosed = await cdp.eval(`(() => {
          const modals = [...document.querySelectorAll('.kiln-portal .kiln-modal')];
          return modals.every((m) => m.getAttribute('aria-hidden') === 'true');
        })()`);
        assert(confirmClosed === true, `${spec.path} Escape did not close confirm modal`);
        checkNote = ', tab/toast/modal+Esc';
      } else if (spec.check === 'drawer-focus') {
        const drawerOpened = await cdp.eval(`(() => {
          const btn = document.querySelector('[data-kiln-drawer-open="edit-drawer"]');
          if (!btn) return null;
          btn.focus();
          btn.click();
          const drawer = document.getElementById('edit-drawer');
          return {
            inPortal: Boolean(drawer && drawer.closest('.kiln-portal')),
            open: Boolean(drawer && drawer.getAttribute('aria-hidden') === 'false'),
          };
        })()`);
        assert(drawerOpened && drawerOpened.inPortal && drawerOpened.open, `${spec.path} edit-drawer did not open in .kiln-portal: ${JSON.stringify(drawerOpened)}`);
        await waitFrames(60);
        await dispatchKey('Escape', 'Escape', 27);
        await waitFrames(100);
        const drawerClosed = await cdp.eval(`(() => {
          const btn = document.querySelector('[data-kiln-drawer-open="edit-drawer"]');
          const drawer = document.getElementById('edit-drawer');
          return {
            closed: Boolean(drawer && drawer.getAttribute('aria-hidden') === 'true'),
            focusReturned: document.activeElement === btn,
            activeTag: document.activeElement?.tagName || '',
          };
        })()`);
        assert(drawerClosed.closed, `${spec.path} Escape did not close edit-drawer`);
        assert(drawerClosed.focusReturned, `${spec.path} Escape did not return focus to drawer trigger (active=${drawerClosed.activeTag})`);
        checkNote = ', drawer+Esc+focus';
      } else if (spec.check === 'save-bar') {
        const sbDirty = await cdp.eval(`(() => {
          const form = document.getElementById('tpl-settings-form');
          const bar = document.querySelector('[data-kiln-save-bar]');
          const input = document.getElementById('set-store-name');
          if (!form || !bar || !input) return null;
          const initialHidden = bar.hidden;
          input.value = input.value + '!';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          input.dispatchEvent(new Event('change', { bubbles: true }));
          const dirtyHidden = bar.hidden;
          window.KilnUI.forms.markClean(form);
          return { initialHidden, dirtyHidden };
        })()`);
        assert(sbDirty && sbDirty.initialHidden === true && sbDirty.dirtyHidden === false, `${spec.path} save-bar did not show on dirty: ${JSON.stringify(sbDirty)}`);
        await waitFrames(350);
        const cleanHidden = await cdp.eval(`Boolean(document.querySelector('[data-kiln-save-bar]')?.hidden)`);
        assert(cleanHidden === true, `${spec.path} save-bar did not hide after markClean animation`);
        checkNote = ', saveBar';
      }

      await setViewport(cdp, 390, 844, true);
      const mobile = await cdp.eval(`({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      })`);
      assert(pageErrors.length === 0, `${spec.path} mobile JS errors: ${pageErrors.join(' | ')}`);
      assert(
        mobile.scrollWidth <= mobile.clientWidth + 1,
        `${spec.path} mobile 390px overflow: scrollWidth=${mobile.scrollWidth} > clientWidth=${mobile.clientWidth}`,
      );

      console.log(`  PASS ${spec.path} (1280px ${desktop.scrollWidth}/${desktop.clientWidth}, 390px ${mobile.scrollWidth}/${mobile.clientWidth}${checkNote})`);
    }

    for (const vpath of Object.keys(VIRTUAL_PAGES)) {
      resetCollectors();
      const isCompatEdge = vpath === '/__smoke__/compat-edge.html';
      await setViewport(cdp, isCompatEdge ? 360 : 1280, isCompatEdge ? 640 : 800, isCompatEdge);
      await waitForPageLoad(cdp, `${baseUrl}${vpath}`);
      await cdp.eval('new Promise(r => setTimeout(r, 80))');
      const result = isCompatEdge
        ? await cdp.eval('window.__runCompatEdge ? window.__runCompatEdge() : null')
        : await cdp.eval('window.__esmSmoke || null');
      assert(pageErrors.length === 0, `${vpath} JS errors: ${pageErrors.join(' | ')}`);
      assert(failedRequests.length === 0, `${vpath} failed requests: ${failedRequests.join(' | ')}`);
      assert(result && result.ok === true, `${vpath} virtual smoke failed: ${JSON.stringify(result)}`);
      console.log(`  PASS ${vpath} (${isCompatEdge ? `360px compat ok, scrollY=${result.beforeY}->${result.restoredY}` : `ESM ok, toast=${result.hasToast}`}, version=${result.version})`);
    }

    console.log(`[smoke-browser] All ${pagesToCheck.length + Object.keys(VIRTUAL_PAGES).length} Chromium checks passed.`);
  } finally {
    cdp?.close();
    if (chromeProc && chromeProc.exitCode === null) {
      chromeProc.kill('SIGTERM');
      await new Promise((r) => setTimeout(r, 200));
      if (chromeProc.exitCode === null) chromeProc.kill('SIGKILL');
    }
    if (server) {
      await new Promise((r) => server.close(r));
    }
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error(`[smoke-browser] FAIL: ${err.message}`);
  process.exit(1);
});
