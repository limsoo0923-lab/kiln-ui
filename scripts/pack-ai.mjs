// Build a self-contained developer reference without trial answers or project history.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { digest } from './audit-policy.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

export function packAI(parent) {
  const { version, buildId, assets } = JSON.parse(read('dist/manifest.json'));
  if (JSON.parse(read('docs/phase-4/public.json')).version !== version ||
      JSON.parse(read('package.json')).version !== version) throw Error('Rebuild the matching version first.');
  const files = [
    'THIRD_PARTY_NOTICES.md', 'CHANGELOG.md', 'index.html', 'dist/manifest.json',
    ...Object.keys(assets).map(name => 'dist/' + name),
    'scripts/audit-plugin.mjs', 'scripts/audit-policy.mjs',
    ...['AI-DEVELOPMENT-GUIDE.md', 'INTEGRATION.md', 'SPEC.md', 'wp-helper.php',
      'docs.js', 'docs.css', 'wp-sim.js', 'playground.js'].map(name => 'docs/' + name),
    ...['start.md', 'registry.md', 'public.json', 'feedback.md', 'audit.md', 'prompts.md'].map(name => 'docs/phase-4/' + name),
    'docs/templates/list-page.js',
    ...['dashboard', 'detail-drawer', 'list-page', 'settings-page'].map(name => 'docs/templates/' + name + '.html'),
    ...['web.php', 'entry.php', 'orders.php', 'orders.js', 'order-service.php', 'log-settings.js',
      'log-settings.php', 'kiln-example.php'].map(name => 'docs/examples/' + name),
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
    let body = read(file);
    if (file.startsWith('dist/') && file !== 'dist/manifest.json' && digest(body) !== assets[file.slice(5)]) {
      throw Error('Invalid build artifact ' + file);
    }
    if (file.endsWith('.md')) {
      // Keep historical references as plain text, never ship reviewer notes.
      body = body.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (link, label, target) => {
        if (target.startsWith('#') || target.includes('://')) return link;
        const relative = path.posix.join(path.posix.dirname(file), target.split('#')[0]);
        if (files.includes(relative)) return link;
        if (/^docs\/phase-[123]\//.test(relative)) return label;
        throw Error(file + ' missing link ' + relative);
      });
    }
    if (file === 'index.html') body = body.replace(/<a href="docs\/phase-3\/evidence\/[^"]+">([^<]+)<\/a>/g, '$1');
    write(file, body);
  }
  const intro = '# Kiln UI ' + version + '\n\n从[AI 接入入口](docs/phase-4/start.md)开始，按[任务选型](docs/phase-4/registry.md)，运行[目标项目审计](docs/phase-4/audit.md)。仅复制 dist 运行资产，保留此包作为开发资料。核对 [manifest](dist/manifest.json) 与实际安装副本。禁止另造通用 UI，按[反馈规则](docs/phase-4/feedback.md)登记缺口和例外。\n\n构建指纹 `' + buildId + '`。已包含构建产物，离线阅读和审计无需 npm install。示例用 PHP 内置服务运行，命令见 docs/examples/web.php 文件头。\n';
  write('README.md', intro);
  write('AGENTS.md', intro);
  write('kit.json', JSON.stringify({ version, buildId, entry: 'docs/phase-4/start.md', files: hashes }, null, 2) + '\n');
  return kit;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = path.join(root, '.tmp');
  fs.mkdirSync(dir, { recursive: true });
  console.log(packAI(fs.mkdtempSync(path.join(dir, 'kit-'))));
}
