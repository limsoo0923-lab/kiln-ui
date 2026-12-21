// Zero-dependency 1-command initializer for installing Kiln UI into a Web Admin or WordPress Plugin project.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = fileURLToPath(new URL('../', import.meta.url));

function toPascalNamespace(rawPrefix) {
  const cleaned = String(rawPrefix || 'my_plugin').replace(/[^a-zA-Z0-9]+/g, ' ').trim();
  const pascal = cleaned.split(/\s+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('');
  return (pascal && /^[A-Za-z]/.test(pascal) ? pascal : 'MyPlugin') + '\\KilnUI';
}

function toSlug(rawPrefix) {
  const slug = String(rawPrefix || 'my-plugin').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return slug || 'my-plugin';
}

export function initProject(targetPath, options = {}) {
  const host = options.host;
  if (!['web', 'wp'].includes(host)) {
    throw new Error('请通过 --host web 或 --host wp 指定目标宿主类型。');
  }
  const kilnRoot = options.kilnRoot || rootDir;
  const distSrc = path.join(kilnRoot, 'dist');
  const manifest = JSON.parse(fs.readFileSync(path.join(distSrc, 'manifest.json'), 'utf8'));

  const targetDir = path.resolve(targetPath);
  const assetsDest = path.resolve(targetDir, options.assetsDir || 'assets/kiln-ui');
  fs.mkdirSync(assetsDest, { recursive: true });

  const copied = [];
  const assetEntries = Object.keys(manifest.assets).filter(rel => host === 'wp' || !rel.includes('-wp'));
  for (const rel of ['manifest.json', ...assetEntries]) {
    const srcFile = path.join(distSrc, rel);
    if (!fs.existsSync(srcFile)) continue;
    const dstFile = path.join(assetsDest, rel);
    fs.mkdirSync(path.dirname(dstFile), { recursive: true });
    fs.copyFileSync(srcFile, dstFile);
    copied.push(path.relative(targetDir, dstFile));
  }

  const generated = [];
  const skipped = [];
  const slug = toSlug(options.prefix);
  const relAssets = path.relative(targetDir, assetsDest).split(path.sep).join('/');

  if (host === 'wp') {
    const ns = toPascalNamespace(options.prefix);
    const helperSrc = fs.readFileSync(path.join(kilnRoot, 'docs/wp-helper.php'), 'utf8');
    const customized = helperSrc
      .replace('namespace KilnUIExample;', `namespace ${ns};`)
      .replace('final class Kiln_UI_Helper', 'final class KilnAssets');
    const helperDest = path.join(targetDir, 'includes/KilnAssets.php');
    const helperRel = path.relative(targetDir, helperDest);
    if (fs.existsSync(helperDest) && !options.force) {
      skipped.push(helperRel);
    } else {
      fs.mkdirSync(path.dirname(helperDest), { recursive: true });
      fs.writeFileSync(helperDest, customized);
      generated.push(helperRel);
    }

    if (options.starter) {
      const starterPhp = path.join(targetDir, `${slug}.php`);
      if (!fs.existsSync(starterPhp)) {
        fs.writeFileSync(starterPhp, `<?php
/**
 * Plugin Name: ${slug}
 * Version: 0.1.0
 */
namespace ${ns};

defined( 'ABSPATH' ) || exit;
require_once __DIR__ . '/includes/KilnAssets.php';

add_action( 'admin_menu', static function (): void {
\t$hook = add_menu_page(
\t\t'控制台',
\t\t'控制台',
\t\t'manage_options',
\t\t'${slug}',
\t\tstatic function (): void {
\t\t\tif ( ! current_user_can( 'manage_options' ) || ! KilnAssets::ready() ) {
\t\t\t\treturn;
\t\t\t}
\t\t\t$assets_url = plugin_dir_url( __FILE__ ) . '${relAssets}';
\t\t\tKilnAssets::open_page( '管理控制台', '基于 Kiln UI 构建的 WordPress 插件后台' );
\t\t\techo '<div class="kiln-card"><div class="kiln-card__body kiln-cluster kiln-cluster--between">';
\t\t\techo '<span>静态资源与作用域隔离已就绪。</span>';
\t\t\techo '<button type="button" class="kiln-btn kiln-btn--primary">' . KilnAssets::icon( 'check', $assets_url ) . '<span>验证交互</span></button>';
\t\t\techo '</div></div>';
\t\t\tKilnAssets::close_page();
\t\t}
\t);
\tadd_action( 'admin_enqueue_scripts', static function ( string $current ) use ( $hook ): void {
\t\tif ( $current === $hook ) {
\t\t\tKilnAssets::enqueue( plugin_dir_url( __FILE__ ) . '${relAssets}', __DIR__ . '/${relAssets}' );
\t\t}
\t} );
} );
`);
        generated.push(path.relative(targetDir, starterPhp));
      }
    }
  } else if (options.starter) {
    const starterHtml = path.join(targetDir, 'index.html');
    if (!fs.existsSync(starterHtml)) {
      fs.writeFileSync(starterHtml, `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>管理后台</title>
  <link rel="stylesheet" href="./${relAssets}/css/kiln-ui.min.css">
  <script defer src="./${relAssets}/js/kiln-ui.min.js"></script>
</head>
<body class="kiln-standalone">
  <div class="kiln-admin">
    <div class="kiln-app" data-kiln-app>
      <div class="kiln-app__dock">
        <aside class="kiln-app__sidebar">
          <div class="kiln-app__brand">
            <span class="kiln-app__mark" aria-hidden="true">K</span>
            <span class="kiln-app__name">管理控制台</span>
            <button type="button" class="kiln-drawer__close kiln-app__close" data-kiln-drawer-close aria-label="关闭菜单">
              <svg class="kiln-icon" aria-hidden="true"><use href="./${relAssets}/icons/kiln-ui.svg#x"></use></svg>
            </button>
          </div>
          <nav class="kiln-app__nav" id="app-main-nav" aria-label="主导航">
            <a class="kiln-app__item" href="#overview" aria-current="page">
              <svg class="kiln-icon" aria-hidden="true"><use href="./${relAssets}/icons/kiln-ui.svg#layout-dashboard"></use></svg>
              <span>经营概览</span>
            </a>
          </nav>
        </aside>
      </div>
      <div class="kiln-app__workspace">
        <header class="kiln-app__bar">
          <button type="button" class="kiln-btn kiln-btn--ghost kiln-btn--icon kiln-app__menu" aria-label="打开菜单" aria-controls="app-mobile-drawer" aria-expanded="false">
            <svg class="kiln-icon" aria-hidden="true"><use href="./${relAssets}/icons/kiln-ui.svg#menu"></use></svg>
          </button>
          <ol class="kiln-breadcrumb">
            <li aria-current="page">经营概览</li>
          </ol>
        </header>
        <main>
          <div class="kiln-shell kiln-stack">
            <header class="kiln-page-header">
              <div class="kiln-page-header__copy">
                <h1 class="kiln-title">经营概览</h1>
                <p class="kiln-subtitle">Kiln UI 现代 Web Admin 核心资产已挂载就绪。</p>
              </div>
            </header>
            <section class="kiln-card">
              <div class="kiln-card__body kiln-cluster kiln-cluster--between">
                <span>点击按钮测试全局轻提示反馈。</span>
                <button type="button" class="kiln-btn kiln-btn--primary" id="starter-ping-btn">
                  <svg class="kiln-icon" aria-hidden="true"><use href="./${relAssets}/icons/kiln-ui.svg#circle-check"></use></svg>
                  <span>测试交互</span>
                </button>
              </div>
            </section>
          </div>
        </main>
      </div>
      <div class="kiln-drawer kiln-drawer--left kiln-app-drawer" id="app-mobile-drawer" data-kiln-drawer aria-hidden="true" inert>
        <div class="kiln-drawer__panel" role="dialog" aria-modal="true" aria-label="移动导航">
          <div class="kiln-drawer__body"></div>
        </div>
      </div>
    </div>
  </div>
  <script>
    document.addEventListener('DOMContentLoaded', () => {
      document.getElementById('starter-ping-btn')?.addEventListener('click', () => {
        KilnUI.toast.show({ type: 'success', title: 'Kiln UI 运行正常' });
      });
    });
  </script>
</body>
</html>
`);
      generated.push(path.relative(targetDir, starterHtml));
    }
  }

  return {
    host,
    version: manifest.version,
    buildId: manifest.buildId,
    targetDir,
    assetsDest,
    copiedCount: copied.length,
    generated,
    skipped,
  };
}

const usage = 'node scripts/init-project.mjs <target-dir> --host web|wp [--prefix <plugin_slug>] [--assets-dir <rel-dir>] [--starter] [--force]';

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let target;
  const opts = { prefix: 'my_plugin', starter: false, force: false };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '-h' || a === '--help') {
      console.log(usage);
      process.exit(0);
    } else if (a === '--starter') {
      opts.starter = true;
    } else if (a === '--force') {
      opts.force = true;
    } else if (a === '--host' && args[i + 1]) {
      opts.host = args[++i];
    } else if (a === '--prefix' && args[i + 1]) {
      opts.prefix = args[++i];
    } else if (a === '--assets-dir' && args[i + 1]) {
      opts.assetsDir = args[++i];
    } else if (!target && !a.startsWith('-')) {
      target = a;
    } else {
      console.error(usage);
      process.exit(1);
    }
  }
  if (!target || !opts.host) {
    console.error(usage);
    process.exit(1);
  }
  try {
    const res = initProject(target, opts);
    console.log(`Kiln UI v${res.version} (${res.host}) 已初始化至 ${res.targetDir}`);
    console.log(`  已拷贝静态资产: ${res.copiedCount} 个文件 -> ${path.relative(res.targetDir, res.assetsDest)}`);
    if (res.generated.length) console.log(`  已生成脚手架文件: ${res.generated.join(', ')}`);
    if (res.skipped.length) console.log(`  已跳过已存在文件（如需覆盖请追加 --force）: ${res.skipped.join(', ')}`);
    console.log(`  交付前审计命令: node scripts/audit-plugin.mjs "${res.targetDir}" --host ${res.host} --assets "${res.assetsDest}" --strict`);
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
}
