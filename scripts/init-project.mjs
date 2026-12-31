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

const OFFICIAL_WP_HELPER_METHODS = new Set([
  'ready',
  'enqueue',
  'icon',
  'brand_icon',
  'sanitize_classes',
  'allowed_actions_html',
  'open_page',
  'close_page',
]);

function extractWpHelperMeta(content) {
  const nsMatch = content.match(/^\s*namespace\s+([A-Za-z_\\][A-Za-z0-9_\\]*)\s*;/m);
  const classMatch = content.match(/^\s*(?:final\s+)?class\s+([A-Za-z_][A-Za-z0-9_]*)\b/m);
  const methods = [];
  for (const m of content.matchAll(/\bfunction\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/g)) {
    methods.push(m[1]);
  }
  const customMethods = [...new Set(methods.filter(name => !OFFICIAL_WP_HELPER_METHODS.has(name)))];
  return {
    namespace: nsMatch ? nsMatch[1] : null,
    className: classMatch ? classMatch[1] : 'KilnAssets',
    customMethods,
    hasCustomChanges: customMethods.length > 0,
  };
}

function renderWpHelper(kilnRoot, namespace, className = 'KilnAssets') {
  const helperSrc = fs.readFileSync(path.join(kilnRoot, 'docs/wp-helper.php'), 'utf8');
  return helperSrc
    .replace('namespace KilnUIExample;', `namespace ${namespace};`)
    .replace('final class Kiln_UI_Helper', `final class ${className}`);
}

function inspectWpHelper(targetDir, latestVersion) {
  const helperDest = path.join(targetDir, 'includes/KilnAssets.php');
  const helperRel = toPosixRel(targetDir, helperDest);
  if (!fs.existsSync(helperDest)) {
    return {
      path: helperRel,
      exists: false,
      version: null,
      versionMismatch: false,
      missingMethods: [],
      needsUpdate: false,
      namespace: null,
      className: 'KilnAssets',
      customMethods: [],
      hasCustomChanges: false,
    };
  }
  const content = fs.readFileSync(helperDest, 'utf8');
  const meta = extractWpHelperMeta(content);
  const verMatch = content.match(/const\s+VERSION\s*=\s*['"]([^'"]+)['"]/);
  const version = verMatch ? verMatch[1] : null;
  const versionMismatch = version !== latestVersion;
  const missingMethods = [];
  if (!content.includes('function brand_icon(')) missingMethods.push('brand_icon');
  if (!content.includes('$actions_html')) missingMethods.push('open_page 新增参数 $root_class / $actions_html');
  if (!content.includes('function sanitize_classes(')) missingMethods.push('sanitize_classes');
  if (!content.includes('function allowed_actions_html(')) missingMethods.push('allowed_actions_html');
  return {
    path: helperRel,
    exists: true,
    version,
    versionMismatch,
    missingMethods,
    needsUpdate: versionMismatch || missingMethods.length > 0,
    ...meta,
  };
}

function inspectPrivateStyles(targetDir, latestBuildId) {
  const file = path.join(targetDir, '.kiln/private-styles.json');
  if (!fs.existsSync(file)) return null;
  try {
    const list = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Array.isArray(list)) return null;
    const labelOf = (item, idx) => String(item?.id || item?.selector || item?.file || `#${idx + 1}`);
    const staleDomainIds = [];
    const temporaryIds = [];
    let staleCount = 0;
    let temporaryCount = 0;
    let temporaryStaleCount = 0;
    let domainCount = 0;
    list.forEach((item, idx) => {
      if (!item || typeof item !== 'object') return;
      const isTemp = item.kind === 'temporary';
      const isStale = item.buildId !== latestBuildId;
      if (isStale) staleCount += 1;
      if (isTemp) {
        temporaryCount += 1;
        temporaryIds.push(labelOf(item, idx));
        if (isStale) temporaryStaleCount += 1;
      } else {
        domainCount += 1;
        if (isStale) staleDomainIds.push(labelOf(item, idx));
      }
    });
    return {
      path: toPosixRel(targetDir, file),
      total: list.length,
      staleCount,
      temporaryCount,
      temporaryStaleCount,
      domainCount,
      domainStaleCount: staleDomainIds.length,
      staleDomainIds,
      temporaryIds,
    };
  } catch {
    return {
      path: toPosixRel(targetDir, file),
      total: 0,
      staleCount: 0,
      temporaryCount: 0,
      temporaryStaleCount: 0,
      domainCount: 0,
      domainStaleCount: 0,
      staleDomainIds: [],
      temporaryIds: [],
      parseError: true,
    };
  }
}

const CACHE_BUST_EXTS = new Set(['.html', '.htm', '.php', '.ejs', '.hbs', '.njk', '.jsx', '.tsx', '.vue', '.svelte', '.twig', '.astro']);
const CACHE_BUST_SKIP_DIRS = new Set([...SKIP_DIRS, 'vendor', 'dist', 'build', '.next', '.nuxt', 'coverage']);

function scanCacheBustRefs(targetDir, assetsDest, latestBuildId) {
  const expectedVersion = String(latestBuildId || '').slice(0, 8);
  const refs = [];
  let total = 0;
  let staleQueryCount = 0;
  let unversionedCount = 0;
  let scannedFiles = 0;
  const MAX_FILES = 500;
  const MAX_BYTES = 512 * 1024;
  const normalizedAssets = path.resolve(assetsDest);
  const assetRe = /\b(kiln-ui(?:-wp)?(?:\.min)?\.(?:css|js))(?:\?([^"'\s<>)]*))?/g;
  const dynamicRe = /\$\{|<\?|\{\{|<%|__\w+__/;

  function walk(dir, depth) {
    if (depth > 8 || scannedFiles >= MAX_FILES) return;
    if (path.resolve(dir) === normalizedAssets) return;
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (scannedFiles >= MAX_FILES) return;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (CACHE_BUST_SKIP_DIRS.has(entry.name)) continue;
        walk(full, depth + 1);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (!CACHE_BUST_EXTS.has(ext)) continue;
        let stat;
        try {
          stat = fs.statSync(full);
        } catch {
          continue;
        }
        if (stat.size > MAX_BYTES) continue;
        scannedFiles += 1;
        let text;
        try {
          text = fs.readFileSync(full, 'utf8');
        } catch {
          continue;
        }
        if (!text.includes('kiln-ui')) continue;
        const lines = text.split(/\r?\n/);
        const relFile = toPosixRel(targetDir, full);
        lines.forEach((lineText, idx) => {
          if (!lineText.includes('kiln-ui')) return;
          assetRe.lastIndex = 0;
          let m;
          while ((m = assetRe.exec(lineText)) !== null) {
            const asset = m[1];
            const query = m[2] || '';
            if (query && dynamicRe.test(query)) continue;
            total += 1;
            const vMatch = query.match(/(?:^|&)v=([^&#]+)/);
            const currentVersion = vMatch ? vMatch[1] : null;
            const needsUpdate = currentVersion !== expectedVersion;
            if (needsUpdate) {
              if (currentVersion) staleQueryCount += 1;
              else unversionedCount += 1;
              refs.push({
                file: relFile,
                line: idx + 1,
                asset,
                query: query ? `?${query}` : '',
                currentVersion,
                expectedVersion,
                needsUpdate: true,
              });
            }
          }
        });
      }
    }
  }

  walk(targetDir, 0);
  const MAX_REFS = 40;
  return {
    total,
    outdatedCount: refs.length,
    staleQueryCount,
    unversionedCount,
    refs: refs.slice(0, MAX_REFS),
    truncated: refs.length > MAX_REFS,
  };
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
    warnings.push(`${wpHelper.path} 需要同步更新：${reasons.join('；')}。请运行 kiln-ui spec --wp-helper 对照官方模板最小合并，或在确认无自定义改动时加 --force 覆盖。`);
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
    const helperDest = path.join(targetDir, 'includes/KilnAssets.php');
    const helperRel = path.relative(targetDir, helperDest);
    const existingHelper = fs.existsSync(helperDest) ? extractWpHelperMeta(fs.readFileSync(helperDest, 'utf8')) : null;
    const hasExplicitPrefix = Boolean(options.prefixExplicit || (options.prefix && options.prefix !== 'my_plugin'));
    const ns = hasExplicitPrefix
      ? toPascalNamespace(options.prefix)
      : (existingHelper?.namespace || toPascalNamespace(options.prefix));
    const className = existingHelper?.className || 'KilnAssets';
    const customized = renderWpHelper(kilnRoot, ns, className);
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
    postWarnings.push(`${afterWpHelper.path} 仍落后于新版（VERSION=${afterWpHelper.version || '缺失'}，最新 ${manifest.version}），请运行 kiln-ui spec --wp-helper 对照合并更新或加 --force 覆盖。`);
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

function planAndSyncAssets(kilnRoot, targetDir, assetsDest, host, manifest, options = {}) {
  const distSrc = path.join(kilnRoot, 'dist');
  const assetEntries = Object.keys(manifest.assets).filter(rel => host === 'wp' || !rel.includes('-wp'));
  const filesToSync = ['manifest.json', ...assetEntries];
  const added = [];
  const updated = [];
  let unchangedCount = 0;

  for (const rel of filesToSync) {
    const srcFile = path.join(distSrc, rel);
    if (!fs.existsSync(srcFile)) continue;
    const dstFile = path.join(assetsDest, rel);
    const srcBytes = fs.readFileSync(srcFile);
    const relOut = toPosixRel(targetDir, dstFile);
    if (!fs.existsSync(dstFile)) {
      added.push(relOut);
      if (!options.dryRun) {
        fs.mkdirSync(path.dirname(dstFile), { recursive: true });
        fs.writeFileSync(dstFile, srcBytes);
      }
    } else {
      const dstBytes = fs.readFileSync(dstFile);
      if (sha256(dstBytes) !== sha256(srcBytes)) {
        updated.push(relOut);
        if (!options.dryRun) {
          fs.mkdirSync(path.dirname(dstFile), { recursive: true });
          fs.writeFileSync(dstFile, srcBytes);
        }
      } else {
        unchangedCount += 1;
      }
    }
  }

  const typesSrc = path.join(kilnRoot, 'types/kiln-ui.d.ts');
  const typesDst = path.join(assetsDest, 'types/kiln-ui.d.ts');
  const typesExisted = fs.existsSync(typesDst);
  const includeTypes = options.types === undefined ? (host === 'web' || typesExisted) : Boolean(options.types);
  let typesAction = 'skip';
  let typesFile = null;
  if (includeTypes && fs.existsSync(typesSrc)) {
    typesFile = toPosixRel(targetDir, typesDst);
    const srcBytes = fs.readFileSync(typesSrc);
    if (!typesExisted) {
      typesAction = 'add';
      if (!options.dryRun) {
        fs.mkdirSync(path.dirname(typesDst), { recursive: true });
        fs.writeFileSync(typesDst, srcBytes);
      }
    } else if (sha256(fs.readFileSync(typesDst)) !== sha256(srcBytes)) {
      typesAction = 'update';
      if (!options.dryRun) {
        fs.mkdirSync(path.dirname(typesDst), { recursive: true });
        fs.writeFileSync(typesDst, srcBytes);
      }
    } else {
      typesAction = 'unchanged';
    }
  }

  return { added, updated, unchangedCount, types: { file: typesFile, action: typesAction } };
}

export function updateProject(targetPath, options = {}) {
  const host = options.host;
  if (!['web', 'wp'].includes(host)) {
    throw new Error('请通过 --host web 或 --host wp 指定目标宿主类型。');
  }
  const kilnRoot = options.kilnRoot || rootDir;
  const distSrc = path.join(kilnRoot, 'dist');
  const latestManifest = JSON.parse(fs.readFileSync(path.join(distSrc, 'manifest.json'), 'utf8'));
  const targetDir = path.resolve(targetPath);

  const initialProbe = inspectProject(targetDir, { host, assetsDir: options.assetsDir, kilnRoot });
  if (initialProbe.state === 'fresh') {
    const err = new Error('未检测到现有 Kiln UI 安装，无法执行 update。如需新接入请运行 kiln-ui init。');
    err.code = 'NOT_INSTALLED';
    throw err;
  }
  if (initialProbe.duplicateAssets && !options.assetsDir) {
    const err = new Error(
      `检测到多份 Kiln UI 资源目录（${initialProbe.detectedAssetDirs.join(', ')}），请先清理多余旧副本，或通过 --assets-dir <rel> 指定唯一升级目录。`
    );
    err.code = 'DUPLICATE_ASSETS';
    throw err;
  }

  const resolvedAssetsRel = options.assetsDir || initialProbe.installed?.dir || 'assets/kiln-ui';
  const before =
    resolvedAssetsRel === toPosixRel(targetDir, initialProbe.assetsDest)
      ? initialProbe
      : inspectProject(targetDir, { host, assetsDir: resolvedAssetsRel, kilnRoot });
  const assetsDest = before.assetsDest;
  const dryRun = Boolean(options.dryRun);
  const syncHelper = Boolean(options.syncHelper || options.force);
  const syncPrivateStyles = Boolean(options.syncPrivateStyles);

  const assetPlan = planAndSyncAssets(kilnRoot, targetDir, assetsDest, host, latestManifest, {
    dryRun,
    types: options.types,
  });

  // WP helper sync (namespace-safe, protects custom methods unless --force)
  let wpHelperSyncAction = 'none';
  let wpHelperAfter = before.wpHelper;
  if (host === 'wp' && before.wpHelper && before.wpHelper.exists) {
    if (before.wpHelper.needsUpdate || options.force) {
      if (!syncHelper) {
        wpHelperSyncAction = 'needs-sync-flag';
      } else if (before.wpHelper.hasCustomChanges && !options.force) {
        wpHelperSyncAction = 'skipped-customized';
      } else if (dryRun) {
        wpHelperSyncAction = 'would-update';
      } else {
        const helperDest = path.join(targetDir, before.wpHelper.path);
        const ns = options.prefixExplicit
          ? toPascalNamespace(options.prefix)
          : (before.wpHelper.namespace || toPascalNamespace(options.prefix));
        const className = before.wpHelper.className || 'KilnAssets';
        fs.writeFileSync(helperDest, renderWpHelper(kilnRoot, ns, className));
        wpHelperSyncAction = 'updated';
        wpHelperAfter = inspectWpHelper(targetDir, latestManifest.version);
      }
    }
  }

  // Private styles sync: only updates retained non-temporary ("domain") entries; never auto-renews temporary gaps.
  let privateStylesSyncAction = 'none';
  let privateStylesUpdatedIds = [];
  let privateStylesAfter = before.privateStyles;
  if (before.privateStyles) {
    if (before.privateStyles.parseError) {
      privateStylesSyncAction = 'parse-error';
    } else if (before.privateStyles.domainStaleCount > 0) {
      if (!syncPrivateStyles) {
        privateStylesSyncAction = 'needs-sync-flag';
      } else if (dryRun) {
        privateStylesSyncAction = 'would-update-domain';
        privateStylesUpdatedIds = [...before.privateStyles.staleDomainIds];
      } else {
        const psFile = path.join(targetDir, before.privateStyles.path);
        const list = JSON.parse(fs.readFileSync(psFile, 'utf8'));
        const updatedIds = [];
        const labelOf = (item, idx) => String(item?.id || item?.selector || item?.file || `#${idx + 1}`);
        const nextList = list.map((item, idx) => {
          if (!item || typeof item !== 'object') return item;
          if (item.kind === 'temporary') return item;
          if (item.buildId !== latestManifest.buildId) {
            updatedIds.push(labelOf(item, idx));
            return { ...item, buildId: latestManifest.buildId };
          }
          return item;
        });
        fs.writeFileSync(psFile, JSON.stringify(nextList, null, 2) + '\n');
        privateStylesSyncAction = 'updated-domain';
        privateStylesUpdatedIds = updatedIds;
        privateStylesAfter = inspectPrivateStyles(targetDir, latestManifest.buildId);
      }
    }
  }

  const cacheBustRefs =
    host === 'web'
      ? scanCacheBustRefs(targetDir, assetsDest, latestManifest.buildId)
      : { total: 0, outdatedCount: 0, staleQueryCount: 0, unversionedCount: 0, refs: [], truncated: false };

  const warnings = [];
  const nextSteps = [];
  if (before.state === 'legacy-1x') {
    warnings.push('检测到旧版 1.x 升级：请核对页面根容器 .kiln-admin 与自定义样式冲突，并在升级后执行严格 audit + verify。');
  }
  if (before.duplicateAssets) {
    warnings.push(`检测到多份 Kiln UI 资源目录（${before.detectedAssetDirs.join(', ')}），请清理非权威旧副本，否则静态审计会报 uncovered。`);
  }
  if (wpHelperSyncAction === 'needs-sync-flag') {
    warnings.push(`${before.wpHelper.path} 需要同步更新（VERSION=${before.wpHelper.version || '缺失'} -> ${latestManifest.version}），确认后可加 --sync-helper 保留原 namespace 自动同步。`);
  } else if (wpHelperSyncAction === 'skipped-customized') {
    warnings.push(`${before.wpHelper.path} 检测到自定义方法（${before.wpHelper.customMethods.join(', ')}），已跳过自动覆写；请运行 kiln-ui spec --wp-helper 对照官方模板手工合并，或在确认后加 --force 强制覆盖。`);
  }
  if (privateStylesSyncAction === 'parse-error') {
    warnings.push(`${before.privateStyles.path} JSON 格式损坏无法解析，请修复后再运行静态审计。`);
  } else if (privateStylesSyncAction === 'needs-sync-flag') {
    warnings.push(`${before.privateStyles.path} 有 ${before.privateStyles.domainStaleCount} 条 domain 私有样式绑定旧 buildId，可加 --sync-private-styles 同步对齐。`);
  }
  if (privateStylesAfter && privateStylesAfter.temporaryCount > 0) {
    warnings.push(
      `${privateStylesAfter.path} 含 ${privateStylesAfter.temporaryCount} 条 temporary 临时缺口（${privateStylesAfter.temporaryIds.join(', ')}），update 不会自动续期；请复查新版是否已内置覆盖并清理。`
    );
  }
  if (cacheBustRefs.staleQueryCount > 0 || (before.state !== 'up-to-date' && cacheBustRefs.outdatedCount > 0)) {
    const shortId = latestManifest.buildId.slice(0, 8);
    warnings.push(`检测到 ${cacheBustRefs.outdatedCount} 处静态资源引用未对齐 ?v=${shortId}（如 ${cacheBustRefs.refs[0].file}:${cacheBustRefs.refs[0].line}），建议同步刷新缓存参数。`);
  }

  const assetsDirty =
    assetPlan.added.length > 0 ||
    assetPlan.updated.length > 0 ||
    assetPlan.types.action === 'add' ||
    assetPlan.types.action === 'update';
  const helperDirty = Boolean(host === 'wp' && wpHelperAfter?.exists && wpHelperAfter.needsUpdate);
  const privateStylesDirty = Boolean(privateStylesAfter && (privateStylesAfter.parseError || privateStylesAfter.staleCount > 0));
  const needsAction =
    before.state !== 'up-to-date' ||
    assetsDirty ||
    Boolean(host === 'wp' && before.wpHelper?.exists && before.wpHelper.needsUpdate) ||
    Boolean(before.privateStyles && (before.privateStyles.parseError || before.privateStyles.staleCount > 0)) ||
    cacheBustRefs.staleQueryCount > 0;
  const changed =
    !dryRun &&
    (assetsDirty || wpHelperSyncAction === 'updated' || privateStylesSyncAction === 'updated-domain');

  const status = !needsAction ? 'up-to-date' : dryRun ? 'dry-run' : 'updated';

  if (status === 'dry-run') {
    const flags = ['--host', host];
    if (options.assetsDir) flags.push('--assets-dir', options.assetsDir);
    if (before.wpHelper?.needsUpdate && !before.wpHelper.hasCustomChanges) flags.push('--sync-helper');
    if (before.privateStyles?.domainStaleCount > 0) flags.push('--sync-private-styles');
    nextSteps.push(`确认无误后执行：kiln-ui update "${targetDir}" ${flags.join(' ')}`);
  } else if (status === 'updated' || helperDirty || privateStylesDirty || cacheBustRefs.outdatedCount > 0) {
    nextSteps.push(`kiln-ui audit "${targetDir}" --host ${host} --assets "${assetsDest}" --strict`);
    nextSteps.push(`kiln-ui verify "${targetDir}" --host ${host} --strict`);
  }

  return {
    mode: 'update',
    dryRun,
    status,
    changed,
    needsAction,
    host,
    targetDir,
    assetsDir: resolvedAssetsRel,
    assetsDest,
    previousState: before.state,
    from: before.installed
      ? {
          version: before.installed.version,
          buildId: before.installed.buildId,
          dir: before.installed.dir,
        }
      : null,
    to: {
      version: latestManifest.version,
      buildId: latestManifest.buildId,
      shortBuildId: latestManifest.buildId.slice(0, 8),
    },
    assets: assetPlan,
    wpHelper: wpHelperAfter ? { ...wpHelperAfter, syncAction: wpHelperSyncAction } : null,
    privateStyles: privateStylesAfter
      ? { ...privateStylesAfter, syncAction: privateStylesSyncAction, updatedIds: privateStylesUpdatedIds }
      : null,
    cacheBustRefs,
    duplicateAssets: before.duplicateAssets,
    detectedAssetDirs: before.detectedAssetDirs,
    warnings,
    nextSteps,
  };
}

const usage = 'node scripts/init-project.mjs <target-dir> --host web|wp [--prefix <plugin_slug>] [--assets-dir <rel-dir>] [--starter] [--force] [--ts|--no-types] [--check] [--json]';
const updateUsage = 'kiln-ui update <target-dir> --host web|wp [--assets-dir <rel-dir>] [--dry-run] [--sync-helper] [--sync-private-styles] [--force] [--ts|--no-types] [--json]';

export function runUpdateCli(argv = process.argv.slice(2)) {
  const args = argv;
  let target;
  const opts = { dryRun: false, syncHelper: false, syncPrivateStyles: false, force: false, json: false };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '-h' || a === '--help') {
      console.log(updateUsage);
      return;
    } else if (a === '--dry-run') {
      opts.dryRun = true;
    } else if (a === '--sync-helper') {
      opts.syncHelper = true;
    } else if (a === '--sync-private-styles') {
      opts.syncPrivateStyles = true;
    } else if (a === '--force') {
      opts.force = true;
    } else if (a === '--ts') {
      opts.types = true;
    } else if (a === '--no-types') {
      opts.types = false;
    } else if (a === '--json') {
      opts.json = true;
    } else if (a === '--host' && args[i + 1] && !args[i + 1].startsWith('-')) {
      opts.host = args[++i];
    } else if (a === '--prefix' && args[i + 1] && !args[i + 1].startsWith('-')) {
      opts.prefix = args[++i];
      opts.prefixExplicit = true;
    } else if (a === '--assets-dir' && args[i + 1] && !args[i + 1].startsWith('-')) {
      opts.assetsDir = args[++i];
    } else if (!target && !a.startsWith('-')) {
      target = a;
    } else {
      console.error(updateUsage);
      process.exitCode = 1;
      return;
    }
  }
  if (!target || !opts.host) {
    console.error(updateUsage);
    process.exitCode = 1;
    return;
  }
  try {
    const res = updateProject(target, opts);
    if (opts.json) {
      console.log(JSON.stringify(res, null, 2));
      return;
    }
    const fromLabel = res.from
      ? `v${res.from.version}${res.from.buildId ? ` (${res.from.buildId.slice(0, 12)})` : ''}`
      : '旧版';
    const toLabel = `v${res.to.version} (${res.to.buildId.slice(0, 12)})`;
    const head =
      res.status === 'up-to-date'
        ? `Kiln UI (${res.host}) 已是最新：${toLabel} @ ${res.assetsDir}`
        : res.status === 'dry-run'
          ? `Kiln UI (${res.host}) 升级预览 [dry-run]：${fromLabel} -> ${toLabel} @ ${res.assetsDir}`
          : `Kiln UI (${res.host}) 已完成原地升级：${fromLabel} -> ${toLabel} @ ${res.assetsDir}`;
    console.log(head);
    console.log(
      `  静态资源变更: 新增 ${res.assets.added.length} / 更新 ${res.assets.updated.length} / 未变 ${res.assets.unchangedCount}` +
        (res.assets.types.file ? ` | TS 类型: ${res.assets.types.action} (${res.assets.types.file})` : '')
    );
    if (res.wpHelper && res.wpHelper.exists) {
      console.log(
        `  WP 助手: ${res.wpHelper.path} (namespace=${res.wpHelper.namespace || '未知'}, VERSION=${res.wpHelper.version || '未知'}, 状态=${res.wpHelper.syncAction})`
      );
    }
    if (res.privateStyles) {
      console.log(
        `  私有样式: ${res.privateStyles.path} (domain旧=${res.privateStyles.domainStaleCount}, temporary=${res.privateStyles.temporaryCount}, 状态=${res.privateStyles.syncAction})`
      );
    }
    if (res.host === 'web' && res.cacheBustRefs.outdatedCount > 0) {
      console.log(`  缓存参数待刷新: ${res.cacheBustRefs.outdatedCount} 处 -> ?v=${res.to.shortBuildId}`);
    }
    for (const w of res.warnings) console.log(`  [注意] ${w}`);
    for (const step of res.nextSteps) console.log(`  [下一步] ${step}`);
  } catch (err) {
    if (opts.json) {
      console.log(JSON.stringify({ mode: 'update', status: 'error', code: err.code || 'UPDATE_FAILED', error: err.message }, null, 2));
    } else {
      console.error(err.message);
    }
    process.exitCode = 1;
  }
}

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
      opts.prefixExplicit = true;
    } else if (a === '--assets-dir' && args[i + 1] && !args[i + 1].startsWith('-')) {
      opts.assetsDir = args[++i];
    } else if (!target && !a.startsWith('-')) {
      target = a;
    } else {
      throw new Error(usage);
    }
  }
  if (!target || !opts.host) {
    if (opts.json) {
      console.log(JSON.stringify({ status: 'error', error: usage }));
    } else {
      console.error(usage);
    }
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
    if (opts.json) {
      console.log(JSON.stringify({ status: 'error', error: err.message }));
    } else {
      console.error(err.message);
    }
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
