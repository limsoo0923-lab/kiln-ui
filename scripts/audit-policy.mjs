import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));

export function resolveLang(explicitLang) {
  if (explicitLang !== undefined && explicitLang !== null && explicitLang !== '') {
    return explicitLang;
  }
  const envLang = process.env.KILN_LANG;
  return envLang === 'en' || envLang === 'zh' ? envLang : 'en';
}

export function registryFor(root, host, lang = resolveLang()) {
  const isEn = lang === 'en';
  const tr = (zh, en) => (isEn ? en : zh);
  const policyFile = 'docs/ai/public.json';
  const policy = read(path.join(root, policyFile));
  const dist = path.join(root, 'dist');
  const manifest = read(path.join(dist, 'manifest.json'));
  if (manifest.version !== policy.version || !/^[a-f0-9]{64}$/.test(manifest.buildId)) {
    throw new Error(tr('公开接口表和构建清单不匹配，需提供同版接入包。', 'Public API table and build manifest mismatch; provide a matching integration kit.'));
  }
  const catalogPath = path.join(root, 'kit.json');
  if (fs.existsSync(catalogPath)) {
    const catalog = read(catalogPath);
    const required = [
      'AGENTS.md', 'llms.txt', 'skills/kiln-ui/SKILL.md', 'skills/kiln-ui/references/check.md', 'skills/kiln-ui/references/update.md', 'bin/kiln-ui.mjs',
      policyFile, 'dist/manifest.json', 'docs/ai/registry.md',
      'docs/INTEGRATION.md', 'docs/SPEC.md', 'docs/ai/feedback.md', 'docs/ai/audit.md', 'docs/ai/eval-report.md',
      'scripts/audit-policy.mjs', 'scripts/audit-plugin.mjs', 'scripts/init-project.mjs',
      'scripts/spec-lookup.mjs', 'scripts/mcp-server.mjs',
      'scripts/template-lookup.mjs', 'scripts/verify-runtime.mjs', 'scripts/inspect-runtime.mjs', 'types/kiln-ui.d.ts',
    ];
    if (catalog.version !== policy.version || catalog.buildId !== manifest.buildId ||
        required.some(file => !fs.existsSync(path.join(root, file)) || catalog.files?.[file] !== digest(fs.readFileSync(path.join(root, file))))) {
      throw new Error(tr('离线包中的手册、审计规则或清单不匹配，请重新取得完整接入包。', 'Offline kit manuals, audit rules, or manifest mismatch; obtain a complete matching kit.'));
    }
  }
  const sprite = fs.readFileSync(path.join(dist, 'icons/kiln-ui.svg'), 'utf8');
  const validIcons = new Set([...sprite.matchAll(/<symbol\b[^>]*\bid="([a-z0-9-]+)"/g)].map(m => m[1]));
  const brandPath = path.join(dist, 'icons/kiln-brands.svg');
  const brandSprite = fs.existsSync(brandPath) ? fs.readFileSync(brandPath, 'utf8') : '';
  const validBrandIcons = new Set([...brandSprite.matchAll(/<symbol\b[^>]*\bid="([a-z0-9-]+)"/g)].map(m => m[1]));
  return {
    validIcons, validBrandIcons, manifest, policy,
    validClasses: new Set([...policy.classes, ...(host === 'web' ? [] : policy.wpOnly)]),
    stateClasses: new Set(policy.stateClasses || []),
    attributes: new Set(policy.attributes),
  };
}

function findInstalledAssets(base) {
  const direct = ['assets/kiln-ui', 'dist', '.']
    .map(dir => path.join(base, dir))
    .filter(dir => fs.existsSync(path.join(dir, 'manifest.json')));
  if (direct.length > 0) return direct;
  let current = path.dirname(base);
  while (current && current !== path.dirname(current)) {
    const candidate = path.join(current, 'assets/kiln-ui');
    if (fs.existsSync(path.join(candidate, 'manifest.json'))) {
      return [candidate];
    }
    current = path.dirname(current);
  }
  return [];
}

// Only read predefined asset names. An installed manifest never chooses local file paths.
export function identify(root, base, options, registry, gaps) {
  const isEn = options.lang === 'en';
  const tr = (zh, en) => (isEn ? en : zh);
  const reference = path.join(root, 'dist');
  const { version, buildId, assets } = registry.manifest;
  const { host } = options;
  if (!['web', 'wp'].includes(host)) gaps.push(tr('未指定宿主，使用 --host web 或 --host wp。', 'Host not specified; pass --host web or --host wp.'));
  const candidates = options.assets ? [path.resolve(options.assets)] : findInstalledAssets(base);
  const dir = candidates.length === 1 ? candidates[0] : null;
  const result = { host: host || null, directory: dir, expected: { version, buildId }, installed: null, verified: false };
  if (!dir) {
    gaps.push(
      candidates.length > 1
        ? tr('检测到多个目标清单，无法唯一定位，请使用 --assets 指定实际安装目录。', 'Multiple asset manifests found; pass --assets to specify the installed directory.')
        : tr('未在当前目录及上级项目根目录找到 assets/kiln-ui/manifest.json，请使用 --assets 指定实际安装目录。', 'Could not locate assets/kiln-ui/manifest.json in this or parent directories; pass --assets.')
    );
    return result;
  }
  const examples = fs.realpathSync(path.join(root, 'docs'));
  const project = fs.realpathSync(base);
  if (fs.existsSync(dir) && fs.realpathSync(dir) === fs.realpathSync(reference)
      && !project.startsWith(examples + path.sep) && project !== examples) {
    gaps.push(tr('不能用工具自带 dist 替代业务项目的安装副本。', 'Do not pass the toolkit dist/ directory in place of a project install copy.'));
    return result;
  }
  let installed;
  try {
    installed = read(path.join(dir, 'manifest.json'));
  } catch {
    gaps.push(tr('安装清单缺失或无效。请核实目标版本，不要用开发库代替。', 'Installed manifest is missing or invalid. Verify the target version.'));
    return result;
  }
  result.installed = { version: installed?.version, buildId: installed?.buildId };
  if (!installed?.assets || typeof installed.assets !== 'object') {
    gaps.push(tr('安装清单缺失或无效。请核实目标版本，不要用开发库代替。', 'Installed manifest is missing or invalid. Verify the target version.'));
    return result;
  }
  const allowMismatch = Boolean(options?.allowVersionMismatch);
  const isMismatch = installed?.version !== version || installed?.buildId !== buildId;
  if (isMismatch && !allowMismatch) {
    gaps.push(tr('安装版本或构建指纹不一致，请改用与项目相符的离线接入包。', 'Installed version or buildId mismatch; use a matching kit/version.'));
    return result;
  }
  if (isMismatch) {
    result.versionMismatch = true;
  }
  const names = ['icons/kiln-ui.svg', 'icons/LUCIDE-LICENSE.txt'];
  if (fs.existsSync(path.join(dir, 'icons/kiln-brands.svg'))) names.push('icons/kiln-brands.svg');
  for (const ext of ['css', 'js']) {
    for (const suffix of ['', '-wp']) {
      const normal = ext + '/kiln-ui' + suffix + '.' + ext;
      const min = ext + '/kiln-ui' + suffix + '.min.' + ext;
      const required = !suffix || host === 'wp';
      const found = [normal, min].filter(name => fs.existsSync(path.join(dir, name)));
      names.push(...found);
      if (!found.length && required) names.push(min);
    }
  }
  const failed = names.filter(name => {
    try {
      if (isMismatch) {
        return !installed.assets[name]
          || digest(fs.readFileSync(path.join(dir, name))) !== installed.assets[name];
      }
      return !assets[name] || installed.assets[name] !== assets[name]
        || digest(fs.readFileSync(path.join(reference, name))) !== assets[name]
        || digest(fs.readFileSync(path.join(dir, name))) !== assets[name];
    } catch { return true; }
  });
  if (failed.length) gaps.push(tr('安装资源缺失或 SHA-256 不匹配：', 'Installed assets missing or SHA-256 mismatch: ') + failed.join(', '));
  result.verified = !failed.length && ['web', 'wp'].includes(host);
  return result;
}

export function auditStyles(css, offset, push, lineAt, gap, host, lang = resolveLang()) {
  const isEn = lang === 'en';
  const tr = (zh, en) => (isEn ? en : zh);
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));
  for (const match of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = match[1].trim();
    const declarations = match[2].trim();
    if (!declarations) continue;
    const line = lineAt(offset + match.index + match[1].indexOf(selector));
    const properties = declarations.split(';').map(s => s.trim()).filter(Boolean);
    if (/^\.[\w-]+\.kiln-admin$|^\.kiln-admin\.[\w-]+$/.test(selector)
      && properties.every(p => /^--kiln-primary(?:-hover|-active|-soft|-border)?\s*:/.test(p)
        || (host === 'web' && /^--kiln-host-top\s*:/.test(p)))) continue;
    if (selector === ':where(.kiln-admin a)' && /^text-decoration:\s*none;?$/.test(declarations)) continue;
    if (properties.some(prop => /:\s*[^;]*(?:#[0-9a-f]{3,8}\b|(?:rgba?|hsla?)\s*\()/i.test(prop))) {
      push('warn', 'hardcoded-color', line, tr('复核硬编码色值，界面颜色请用同版 Token。', 'Review hardcoded color; use Kiln UI tokens.'), { selector });
    }
    if (/(?:\.kiln-|(?:^|[\s>+~,])(?:button|input|select|textarea|table|dialog|form|a)(?![\w-])|\[data-kiln-)/i.test(selector)) {
      push('error', 'shared-style-override', line, tr('不要覆盖公共控件或通用元素，查 docs/ai/registry.md。', 'Do not override shared Kiln controls or bare elements; see docs/ai/registry.md.'), { selector });
      continue;
    }
    if (properties.some(prop => /^(?:margin|padding|gap|border-radius|font-size|box-shadow)(?:-[\w-]+)?\s*:[^;]*\d+px\b/i.test(prop))) {
      push('warn', 'hardcoded-ui-size', line, tr('布局、圆角和字号请使用同版 Token。', 'Use Kiln UI tokens for spacing, radius, and font size.'), { selector });
    }
    const control = /(?:^|[. _-])(?:btn|button|modal|badge|drawer|input|card|table|toast|sidebar|select|dropdown)(?:$|[^a-z0-9])/i.test(selector);
    const rule = control ? 'possible-ui-duplicate' : 'private-style';
    push('warn', rule, line,
      control
        ? tr('疑似重造通用控件，先查选型表（kiln-ui spec --registry）并复核。', 'Possible re-implementation of a shared control; check docs/ai/registry.md (or run kiln-ui spec --registry).')
        : tr('复核私有样式的用途和作用域，见 docs/ai/feedback.md（或运行 kiln-ui spec --feedback）。', 'Review the purpose and scope of private CSS; see docs/ai/feedback.md (or run kiln-ui spec --feedback).'),
      { selector, sha256: digest(match[0].trim()) });
  }
  if (/@(?:import|layer|media|supports|container|keyframes)\b|[{}][^{}]*\{[^{}]*\{|&[.:#]/.test(clean)) {
    gap(tr('嵌套规则或外部样式需补查上下文', 'Nested CSS rules or external at-rules require manual context review'));
  }
}

// An exception is a review receipt for one isolated rule, never a file or class waiver.
export function applyReviews(base, identity, findings, reviewRoot = base, lang = resolveLang()) {
  const isEn = lang === 'en';
  const tr = (zh, en) => (isEn ? en : zh);
  let file = path.join(base, '.kiln/private-styles.json');
  if (!fs.existsSync(file) && reviewRoot && reviewRoot !== base) {
    file = path.join(reviewRoot, '.kiln/private-styles.json');
  }
  const exceptions = [];
  if (!fs.existsSync(file)) return exceptions;
  let entries;
  try { entries = read(file); } catch { entries = null; }
  if (!Array.isArray(entries)) {
    findings.push({ severity: 'error', rule: 'invalid-exception', file: '.kiln/private-styles.json', line: 1,
      message: tr('私有样式登记须为 JSON 数组。', 'Private style registry must be a JSON array.') });
    return exceptions;
  }
  const today = new Date().toISOString().slice(0, 10);
  const seen = new Set();
  for (const item of entries) {
    const valid = item && typeof item === 'object' && /^GAP-\d+-R\d+$/.test(item.id || '')
      && ['domain', 'temporary'].includes(item.kind) && typeof item.scope === 'string'
      && /^\.[a-zA-Z][\w-]*$/.test(item.scope) && ['purpose', 'owner', 'exit', 'file', 'selector'].every(k =>
        typeof item[k] === 'string' && item[k].trim()) && !item.file.includes('*') && !item.file.includes('..')
      && Number.isInteger(item.line) && item.line > 0 && /^[a-f0-9]{64}$/.test(item.sha256 || '')
      && item.host === identity.host
      && (item.buildId === identity.expected.buildId || (identity.versionMismatch && item.buildId === identity.installed?.buildId))
      && /^\d{4}-\d{2}-\d{2}$/.test(item.reviewBy || '') && item.reviewBy >= today
      && item.selector.startsWith(item.scope + ' ') && !seen.has(item.id);
    if (!valid) {
      findings.push({ severity: 'error', rule: 'invalid-exception', file: '.kiln/private-styles.json', line: 1,
        message: tr('无效或过期的私有样式登记：', 'Invalid or expired private style exception: ') + (item?.id || 'unknown') });
      continue;
    }
    seen.add(item.id);
    const index = findings.findIndex(f => f.rule === 'private-style'
      && path.resolve(base, f.file) === path.resolve(reviewRoot, item.file)
      && f.line === item.line && f.selector === item.selector && f.sha256 === item.sha256);
    if (index === -1) {
      findings.push({ severity: 'error', rule: 'stale-exception', file: '.kiln/private-styles.json', line: 1,
        message: tr('私有样式登记未匹配当前代码：', 'Private style exception does not match current code: ') + item.id });
    } else {
      exceptions.push({ ...findings.splice(index, 1)[0], severity: 'exception', id: item.id, reviewBy: item.reviewBy });
    }
  }
  return exceptions;
}
