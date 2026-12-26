// Zero-dependency 1-command initializer for installing Kiln UI into a Web Admin or WordPress Plugin project.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function assertSafeAssetsDir(targetDir, rawAssetsDir) {
  const relInput = rawAssetsDir || 'assets/kiln-ui';
  const normInput = String(relInput).trim();
  if (!normInput || path.isAbsolute(normInput) || /(^|[\\/])\.\.([\\/]|$)/.test(normInput)) {
    throw new Error(`--assets-dir 必须是目标项目内的相对路径，不允许越界：${relInput}`);
  }
  const resolved = path.resolve(targetDir, normInput);
  const rel = path.relative(targetDir, resolved);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`--assets-dir 必须位于目标项目目录内：${relInput}`);
  }
  return resolved;
}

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

const SKIP_DIRS = new Set(['node_modules', '.git', '.tmp', '.idea', '.vscode']);

function toPosixRel(baseDir, target) {
  return path.relative(baseDir, target).split(path.sep).join('/') || '.';
}

function readKilnManifest(dir) {
  const file = path.join(dir, 'manifest.json');
  if (!fs.existsSync(file)) return null;
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!data || typeof data !== 'object' || !data.assets || typeof data.assets !== 'object') return null;
    const keys = Object.keys(data.assets);
    if (!keys.some(k => k.includes('kiln-ui'))) return null;
    return data;
  } catch {
    return null;
  }
}

function scanExistingKilnDirs(rootDirPath, maxDepth = 5) {
  const manifestDirs = [];
  const legacyCssDirs = [];
  if (!fs.existsSync(rootDirPath)) return { manifestDirs, legacyCssDirs };

  function walk(dir, depth) {
    if (depth > maxDepth) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    const manifest = readKilnManifest(dir);
    if (manifest) {
      manifestDirs.push(dir);
      return;
    }
    const hasCss = fs.existsSync(path.join(dir, 'css/kiln-ui.min.css')) || fs.existsSync(path.join(dir, 'css/kiln-ui.css'));
    if (hasCss) {
      legacyCssDirs.push(dir);
      return;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (SKIP_DIRS.has(entry.name)) continue;
      if (depth === 0 && entry.name === 'vendor') continue;
      walk(path.join(dir, entry.name), depth + 1);
    }
  }

  walk(rootDirPath, 0);
  return { manifestDirs, legacyCssDirs };
}

function inspectWpHelper(targetDir, latestVersion) {
  const helperDest = path.join(targetDir, 'includes/KilnAssets.php');
  const helperRel = toPosixRel(targetDir, helperDest);
  if (!fs.existsSync(helperDest)) {
    return { path: helperRel, exists: false, version: null, versionMismatch: false, missingMethods: [], needsUpdate: false };
  }
  const content = fs.readFileSync(helperDest, 'utf8');
  const verMatch = content.match(/const\s+VERSION\s*=\s*['"]([^'"]+)['"]/);
  const version = verMatch ? verMatch[1] : null;
  const versionMismatch = version !== latestVersion;
  const missingMethods = [];
  if (!content.includes('function brand_icon(')) missingMethods.push('brand_icon');
  if (!content.includes('$actions_html')) missingMethods.push('open_page 新增参数 $root_class / $actions_html');
  return {
    path: helperRel,
    exists: true,
    version,
    versionMismatch,
    missingMethods,
    needsUpdate: versionMismatch || missingMethods.length > 0,
  };
}

function inspectPrivateStyles(targetDir, latestBuildId) {
  const file = path.join(targetDir, '.kiln/private-styles.json');
  if (!fs.existsSync(file)) return null;
  try {
    const list = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(list)) return null;
    const staleCount = list.filter(item => item && item.buildId !== latestBuildId).length;
    const temporaryCount = list.filter(item => item && item.kind === 'temporary').length;
    return {
      path: toPosixRel(targetDir, file),
      total: list.length,
      staleCount,
      temporaryCount,
    };
  } catch {
    return { path: toPosixRel(targetDir, file), total: 0, staleCount: 0, temporaryCount: 0, parseError: true };
  }
}

export function inspectProject(targetPath, options = {}) {
  const host = options.host;
  if (!['web', 'wp'].includes(host)) {
    throw new Error('请通过 --host web 或 --host wp 指定目标宿主类型。');
  }
  const kilnRoot = options.kilnRoot || rootDir;
  const distSrc = path.join(kilnRoot, 'dist');
  const latestManifest = JSON.parse(fs.readFileSync(path.join(distSrc, 'manifest.json'), 'utf8'));
  const expectedAssets = Object.keys(latestManifest.assets).filter(rel => host === 'wp' || !rel.includes('-wp'));

  const targetDir = path.resolve(targetPath);
  const assetsDest = assertSafeAssetsDir(targetDir, options.assetsDir);
  const { manifestDirs, legacyCssDirs } = scanExistingKilnDirs(targetDir);
  const detectedAll = [...new Set([...manifestDirs, ...legacyCssDirs])];
  const detectedAssetDirs = detectedAll.map(d => toPosixRel(targetDir, d));

  const warnings = [];
  let state = 'fresh';
  let installed = null;

  const directManifest = readKilnManifest(assetsDest);
  const directLegacyCss =
    !directManifest &&
    (fs.existsSync(path.join(assetsDest, 'css/kiln-ui.min.css')) || fs.existsSync(path.join(assetsDest, 'css/kiln-ui.css')));

  if (directManifest) {
    const missingFiles = expectedAssets.filter(rel => !fs.existsSync(path.join(assetsDest, rel)));
    const hashMismatches = expectedAssets.filter(rel => {
      const full = path.join(assetsDest, rel);
      if (!fs.existsSync(full)) return false;
      try {
        return sha256(fs.readFileSync(full)) !== latestManifest.assets[rel];
      } catch {
        return true;
      }
    });
    installed = {
      version: directManifest.version || 'unknown',
      buildId: directManifest.buildId || '',
      dir: toPosixRel(targetDir, assetsDest),
      missingFiles,
      hashMismatches,
    };
    state =
      installed.version === latestManifest.version &&
      installed.buildId === latestManifest.buildId &&
      missingFiles.length === 0 &&
      hashMismatches.length === 0
        ? 'up-to-date'
        : 'outdated';
    if (missingFiles.length > 0) {
      warnings.push(`目标资源目录缺少 ${missingFiles.length} 个必要文件（${missingFiles.slice(0, 3).join(', ')}），需重新安装补齐。`);
    }
    if (hashMismatches.length > 0) {
      warnings.push(`目标资源目录有 ${hashMismatches.length} 个文件 SHA-256 校验不一致（${hashMismatches.slice(0, 3).join(', ')}），请重新同步安装。`);
    }
  } else if (directLegacyCss) {
    installed = { version: '1.x-legacy', buildId: '', dir: toPosixRel(targetDir, assetsDest), missingFiles: ['manifest.json'] };
    state = 'legacy-1x';
  } else if (manifestDirs.length > 0) {
    const altDir = manifestDirs[0];
    const altManifest = readKilnManifest(altDir);
    const missingFiles = expectedAssets.filter(rel => !fs.existsSync(path.join(altDir, rel)));
    installed = {
      version: altManifest.version || 'unknown',
      buildId: altManifest.buildId || '',
      dir: toPosixRel(targetDir, altDir),
      missingFiles,
    };
    state =
      installed.version === latestManifest.version &&
      installed.buildId === latestManifest.buildId &&
      missingFiles.length === 0
        ? 'up-to-date'
        : 'outdated';
    warnings.push(`已在 ${installed.dir} 检测到现有 Kiln UI 资源，建议传 --assets-dir ${installed.dir} 原地更新，避免产生双份副本。`);
  } else if (legacyCssDirs.length > 0) {
    const altDir = legacyCssDirs[0];
    installed = { version: '1.x-legacy', buildId: '', dir: toPosixRel(targetDir, altDir), missingFiles: ['manifest.json'] };
    state = 'legacy-1x';
    warnings.push(`已在 ${installed.dir} 检测到旧版 1.x Kiln UI 资源（无 manifest.json），升级时请传 --assets-dir ${installed.dir} 或清理旧副本。`);
  }

  if (detectedAll.length > 1) {
    warnings.push(`检测到多份 Kiln UI 资源目录（${detectedAssetDirs.join(', ')}），请清理多余旧副本，否则静态审计会报 uncovered。`);
  }

  const wpHelper = host === 'wp' ? inspectWpHelper(targetDir, latestManifest.version) : null;
  if (wpHelper && wpHelper.needsUpdate) {
    const reasons = [];
    if (wpHelper.versionMismatch) reasons.push(`VERSION 为 ${wpHelper.version || '缺失'}（最新为 ${latestManifest.version}），不更新会导致 enqueue() 静默失效`);
    if (wpHelper.missingMethods.length) reasons.push(`缺少新版能力：${wpHelper.missingMethods.join('、')}`);
    warnings.push(`${wpHelper.path} 需要同步更新：${reasons.join('；')}。请按 docs/wp-helper.php 最小合并，或在确认无自定义改动时加 --force 覆盖。`);
  }

  const privateStyles = inspectPrivateStyles(targetDir, latestManifest.buildId);
  if (privateStyles && privateStyles.parseError) {
    warnings.push(`${privateStyles.path} JSON 格式损坏无法解析，请修复后再运行静态审计。`);
  } else if (privateStyles && privateStyles.staleCount > 0) {
    warnings.push(
      `${privateStyles.path} 中有 ${privateStyles.staleCount}/${privateStyles.total} 条私有样式登记绑定了旧 buildId` +
        (privateStyles.temporaryCount > 0 ? `（含 ${privateStyles.temporaryCount} 条 temporary 临时缺口）` : '') +
        '，升级后请复查是否已被新版内置组件覆盖，仍需保留的请同步更新 buildId。'
    );
  }

  return {
    mode: 'check',
    host,
    state,
    targetDir,
    assetsDest,
    latest: { version: latestManifest.version, buildId: latestManifest.buildId },
    installed,
    detectedAssetDirs,
    duplicateAssets: detectedAll.length > 1,
    wpHelper,
    privateStyles,
    warnings,
  };
}

export function initProject(targetPath, options = {}) {
  if (options.check) {
    return inspectProject(targetPath, options);
  }
  const before = inspectProject(targetPath, options);
  const host = options.host;
  const kilnRoot = options.kilnRoot || rootDir;
  const distSrc = path.join(kilnRoot, 'dist');
  const manifest = JSON.parse(fs.readFileSync(path.join(distSrc, 'manifest.json'), 'utf8'));

  const targetDir = path.resolve(targetPath);
  const assetsDest = assertSafeAssetsDir(targetDir, options.assetsDir);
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

  const includeTypes = options.types === undefined ? host === 'web' : Boolean(options.types);
  let typesFile = null;
  if (includeTypes) {
    const typesSrc = path.join(kilnRoot, 'types/kiln-ui.d.ts');
    if (fs.existsSync(typesSrc)) {
      const typesDst = path.join(assetsDest, 'types/kiln-ui.d.ts');
      fs.mkdirSync(path.dirname(typesDst), { recursive: true });
      fs.copyFileSync(typesSrc, typesDst);
      typesFile = path.relative(targetDir, typesDst);
      copied.push(typesFile);
    }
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

  const afterScan = scanExistingKilnDirs(targetDir);
  const afterAllDirs = [...new Set([...afterScan.manifestDirs, ...afterScan.legacyCssDirs])].map(d => toPosixRel(targetDir, d));
  const afterWpHelper = host === 'wp' ? inspectWpHelper(targetDir, manifest.version) : null;
  const afterPrivateStyles = inspectPrivateStyles(targetDir, manifest.buildId);
  const postWarnings = [];
  if (afterAllDirs.length > 1) {
    postWarnings.push(`检测到多份 Kiln UI 资源目录（${afterAllDirs.join(', ')}），请清理多余旧副本，否则静态审计会报 uncovered。`);
  }
  if (afterWpHelper && afterWpHelper.needsUpdate) {
    postWarnings.push(`${afterWpHelper.path} 仍落后于新版（VERSION=${afterWpHelper.version || '缺失'}，最新 ${manifest.version}），请按 docs/wp-helper.php 合并更新或加 --force 覆盖。`);
  }
  if (afterPrivateStyles && afterPrivateStyles.parseError) {
    postWarnings.push(`${afterPrivateStyles.path} JSON 格式损坏无法解析，请修复后再运行静态审计。`);
  } else if (afterPrivateStyles && afterPrivateStyles.staleCount > 0) {
    postWarnings.push(`${afterPrivateStyles.path} 中有 ${afterPrivateStyles.staleCount} 条记录绑定旧 buildId，请复查并更新。`);
  }

  const action = before.state === 'fresh' ? 'fresh' : before.state === 'up-to-date' ? 'reinstall' : 'upgrade';

  return {
    mode: 'init',
    action,
    previousState: before.state,
    previousInstalled: before.installed,
    host,
    version: manifest.version,
    buildId: manifest.buildId,
    targetDir,
    assetsDest,
    copiedCount: copied.length,
    typesFile,
    generated,
    skipped,
    wpHelper: afterWpHelper,
    privateStyles: afterPrivateStyles,
    warnings: postWarnings,
  };
}

const usage = 'node scripts/init-project.mjs <target-dir> --host web|wp [--prefix <plugin_slug>] [--assets-dir <rel-dir>] [--starter] [--force] [--ts|--no-types] [--check] [--json]';

export function runCli(argv = process.argv.slice(2)) {
  const args = argv;
  let target;
  const opts = { prefix: 'my_plugin', starter: false, force: false, check: false, json: false };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '-h' || a === '--help') {
      console.log(usage);
      return;
    } else if (a === '--starter') {
      opts.starter = true;
    } else if (a === '--force') {
      opts.force = true;
    } else if (a === '--ts') {
      opts.types = true;
    } else if (a === '--no-types') {
      opts.types = false;
    } else if (a === '--check') {
      opts.check = true;
    } else if (a === '--json') {
      opts.json = true;
    } else if (a === '--host' && args[i + 1] && !args[i + 1].startsWith('-')) {
      opts.host = args[++i];
    } else if (a === '--prefix' && args[i + 1] && !args[i + 1].startsWith('-')) {
      opts.prefix = args[++i];
    } else if (a === '--assets-dir' && args[i + 1] && !args[i + 1].startsWith('-')) {
      opts.assetsDir = args[++i];
    } else if (!target && !a.startsWith('-')) {
      target = a;
    } else {
      console.error(usage);
      process.exitCode = 1;
      return;
    }
  }
  if (!target || !opts.host) {
    console.error(usage);
    process.exitCode = 1;
    return;
  }
  try {
    const res = initProject(target, opts);
    if (opts.json) {
      console.log(JSON.stringify(res, null, 2));
    } else if (res.mode === 'check') {
      const stateLabels = {
        fresh: '未安装（全新接入）',
        'legacy-1x': '已安装旧版 1.x（无 manifest.json，需升级）',
        outdated: '已安装过期版本（需升级）',
        'up-to-date': '已是最新版本',
      };
      console.log(`Kiln UI 只读诊断 (${res.host}): ${stateLabels[res.state] || res.state}`);
      console.log(`  目标目录: ${res.targetDir}`);
      console.log(`  最新版本: v${res.latest.version} (${res.latest.buildId.slice(0, 12)})`);
      if (res.installed) {
        console.log(`  当前已装: v${res.installed.version}${res.installed.buildId ? ` (${res.installed.buildId.slice(0, 12)})` : ''} @ ${res.installed.dir}`);
      }
      if (res.wpHelper && res.wpHelper.exists) {
        console.log(`  WP 助手: ${res.wpHelper.path} (VERSION=${res.wpHelper.version || '未知'}${res.wpHelper.needsUpdate ? '，需同步更新' : '，已对齐'})`);
      }
      if (res.privateStyles) {
        console.log(`  私有样式: ${res.privateStyles.path} (共 ${res.privateStyles.total} 条，旧 buildId ${res.privateStyles.staleCount} 条)`);
      }
      for (const w of res.warnings) console.log(`  [注意] ${w}`);
    } else {
      const actionLabel = res.action === 'upgrade'
        ? `已从 v${res.previousInstalled?.version || '旧版'}${res.previousInstalled?.buildId ? ` (${res.previousInstalled.buildId.slice(0, 12)})` : ''} 升级至 v${res.version} (${res.buildId.slice(0, 12)})`
        : res.action === 'reinstall'
          ? `已重新同步 v${res.version} (${res.buildId.slice(0, 12)})`
          : `v${res.version} (${res.buildId.slice(0, 12)}) 已初始化`;
      console.log(`Kiln UI (${res.host}) ${actionLabel} -> ${res.targetDir}`);
      console.log(`  已拷贝静态资产: ${res.copiedCount} 个文件 -> ${toPosixRel(res.targetDir, res.assetsDest)}`);
      if (res.typesFile) console.log(`  TypeScript 类型: ${res.typesFile}`);
      if (res.generated.length) console.log(`  已生成脚手架文件: ${res.generated.join(', ')}`);
      if (res.skipped.length) console.log(`  已跳过已存在文件（如需覆盖请追加 --force）: ${res.skipped.join(', ')}`);
      for (const w of res.warnings) console.log(`  [注意] ${w}`);
      console.log(`  交付前审计命令: node scripts/audit-plugin.mjs "${res.targetDir}" --host ${res.host} --assets "${res.assetsDest}" --strict`);
    }
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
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
  runCli();
}
