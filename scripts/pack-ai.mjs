// Build a self-contained developer & AI reference kit without historical archive noise.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { digest } from './audit-policy.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const BINARY_ASSET_RE = /\.(png|jpe?g|webp|gif|ico|woff2)$/i;

export function packAI(parent) {
  const { version, buildId, assets } = JSON.parse(read('dist/manifest.json'));
  if (JSON.parse(read('docs/ai/public.json')).version !== version ||
      JSON.parse(read('package.json')).version !== version) throw Error('Rebuild the matching version first.');
  const files = [
    'README.md', 'README.zh-CN.md', 'AGENTS.md', 'llms.txt', 'LICENSE', 'THIRD_PARTY_NOTICES.md', 'CHANGELOG.md', 'index.html', 'docs.html', 'zh/index.html', 'zh/docs.html', 'dist/manifest.json',
    'bin/kiln-ui.mjs',
    'types/kiln-ui.d.ts',
    'skills/kiln-ui/SKILL.md',
    'skills/kiln-ui/references/check.md',
    'skills/kiln-ui/references/update.md',
    ...Object.keys(assets).map(name => 'dist/' + name),
    'scripts/audit-plugin.mjs', 'scripts/audit-policy.mjs', 'scripts/init-project.mjs', 'scripts/spec-lookup.mjs', 'scripts/template-lookup.mjs', 'scripts/verify-runtime.mjs', 'scripts/inspect-runtime.mjs', 'scripts/mcp-server.mjs',
    ...['INTEGRATION.md', 'SPEC.md', 'wp-helper.php',
      'docs.js', 'docs.css', 'home.js', 'home.css', 'wp-sim.js', 'playground.js'].map(name => 'docs/' + name),
    ...['favicon.svg', 'logo-mark.svg', 'logo-mark-dark.svg', 'logo-app-icon.svg', 'celadon-mug.jpg', 'entry-console-art.jpg', 'sponsor-wechat.png', 'sponsor-alipay.png', 'fonts/plus-jakarta-sans-latin.woff2'].map(name => 'docs/assets/' + name),
    ...['registry.md', 'public.json', 'feedback.md', 'audit.md', 'prompts.md', 'eval-report.md'].map(name => 'docs/ai/' + name),
    'docs/templates/suite-store.js', 'docs/templates/list-page.js',
    ...['dashboard', 'products', 'workbench', 'categories', 'list-page', 'detail-drawer', 'refunds', 'compare', 'marketing', 'finance', 'settings-page', 'entry-states'].map(name => 'docs/templates/' + name + '.html'),
    ...['web.php', 'entry.php', 'orders.php', 'orders.js', 'order-service.php', 'log-settings.js',
      'log-settings.php', 'kiln-example.php', 'react-orders.tsx', 'vue-products.vue', 'svelte-settings.svelte'].map(name => 'docs/examples/' + name),
  ];
  const hashes = {};
  const kit = path.join(parent, 'kiln-ui-' + version);
  fs.mkdirSync(kit);
  function write(file, value) {
    fs.mkdirSync(path.dirname(path.join(kit, file)), { recursive: true });
    fs.writeFileSync(path.join(kit, file), value);
    hashes[file] = digest(value);
  }
  for (const file of files) {
    let body = BINARY_ASSET_RE.test(file) ? fs.readFileSync(path.join(root, file)) : read(file);
    if (file.startsWith('dist/') && file !== 'dist/manifest.json' && digest(body) !== assets[file.slice(5)]) {
      throw Error('Invalid build artifact ' + file);
    }
    if (file.endsWith('.md')) {
      body = body.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (link, label, target) => {
        if (target.startsWith('#') || target.includes('://')) return link;
        const relative = path.posix.join(path.posix.dirname(file), target.split('#')[0]);
        if (files.includes(relative)) return link;
        if (/^docs\/_archive\//.test(relative)) return label;
        throw Error(file + ' missing link ' + relative);
      });
    }
    write(file, body);
  }
  write('kit.json', JSON.stringify({ version, buildId, entry: 'AGENTS.md', files: hashes }, null, 2) + '\n');
  return kit;
}

function isMainEntry(metaUrl) {
  if (!process.argv[1]) return false;
  const selfPath = fileURLToPath(metaUrl);
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(selfPath);
  } catch {
    return path.resolve(process.argv[1]) === path.resolve(selfPath);
  }
}

if (isMainEntry(import.meta.url)) {
  const dir = path.join(root, '.tmp');
  fs.mkdirSync(dir, { recursive: true });
  console.log(packAI(fs.mkdtempSync(path.join(dir, 'kit-'))));
}
