import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));

export function registryFor(root, host) {
  const policyFile = 'docs/phase-4/public.json';
  const policy = read(path.join(root, policyFile));
  const dist = path.join(root, 'dist');
  const manifest = read(path.join(dist, 'manifest.json'));
  if (manifest.version !== policy.version || !/^[a-f0-9]{64}$/.test(manifest.buildId)) {
    throw new Error('公开接口表和构建清单不匹配，需提供同版接入包。');
  }
  const catalogPath = path.join(root, 'kit.json');
  if (fs.existsSync(catalogPath)) {
    const catalog = read(catalogPath);
    const required = [policyFile, 'dist/manifest.json', 'docs/phase-4/start.md', 'docs/phase-4/registry.md',
      'docs/AI-DEVELOPMENT-GUIDE.md', 'docs/INTEGRATION.md', 'docs/SPEC.md',
      'docs/phase-4/feedback.md', 'docs/phase-4/audit.md', 'scripts/audit-policy.mjs', 'scripts/audit-plugin.mjs'];
    if (catalog.version !== policy.version || catalog.buildId !== manifest.buildId ||
        required.some(file => catalog.files?.[file] !== digest(fs.readFileSync(path.join(root, file))))) {
      throw new Error('离线包中的手册、审计规则或清单不匹配，请重新取得完整接入包。');
    }
  }
  const sprite = fs.readFileSync(path.join(dist, 'icons/kiln-ui.svg'), 'utf8');
  const validIcons = new Set([...sprite.matchAll(/<symbol\b[^>]*\bid="([a-z0-9-]+)"/g)].map(m => m[1]));
  return {
    validIcons, manifest, policy,
    validClasses: new Set([...policy.classes, ...(host === 'web' ? [] : policy.wpOnly)]),
    attributes: new Set(policy.attributes),
  };
}

// Only read predefined asset names. An installed manifest never chooses local file paths.
export function identify(root, base, options, registry, gaps) {
  const reference = path.join(root, 'dist');
  const { version, buildId, assets } = registry.manifest;
  const { host } = options;
  if (!['web', 'wp'].includes(host)) gaps.push('未指定宿主，使用 --host web 或 --host wp。');
  const candidates = options.assets ? [path.resolve(options.assets)] :
    ['assets/kiln-ui', 'dist', '.'].map(dir => path.join(base, dir))
      .filter(dir => fs.existsSync(path.join(dir, 'manifest.json')));
  const dir = candidates.length === 1 ? candidates[0] : null;
  const result = { host: host || null, directory: dir, expected: { version, buildId }, installed: null, verified: false };
  if (!dir) {
    gaps.push('无法唯一定位目标清单，使用 --assets 指定实际安装目录。');
    return result;
  }
  const examples = fs.realpathSync(path.join(root, 'docs'));
  const project = fs.realpathSync(base);
  if (fs.existsSync(dir) && fs.realpathSync(dir) === fs.realpathSync(reference)
      && !project.startsWith(examples + path.sep) && project !== examples) {
    gaps.push('不能用工具自带 dist 替代业务项目的安装副本。');
    return result;
  }
  let installed;
  try {
    installed = read(path.join(dir, 'manifest.json'));
  } catch {
    gaps.push('安装清单缺失或无效。请核实目标版本，不要用开发库代替。');
    return result;
  }
  result.installed = { version: installed?.version, buildId: installed?.buildId };
  if (installed?.version !== version || installed?.buildId !== buildId || !installed.assets) {
    gaps.push('安装版本或构建指纹不一致，请改用与项目相符的离线接入包。');
    return result;
  }
  const names = ['icons/kiln-ui.svg', 'icons/LUCIDE-LICENSE.txt'];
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
      return !assets[name] || installed.assets[name] !== assets[name]
        || digest(fs.readFileSync(path.join(reference, name))) !== assets[name]
        || digest(fs.readFileSync(path.join(dir, name))) !== assets[name];
    } catch { return true; }
  });
  if (failed.length) gaps.push('安装资源缺失或 SHA-256 不匹配：' + failed.join(', '));
  result.verified = !failed.length && ['web', 'wp'].includes(host);
  return result;
}

export function auditStyles(css, offset, push, lineAt, gap, host) {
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
      push('warn', 'hardcoded-color', line, '复核硬编码色值，界面颜色请用同版 Token。', { selector });
    }
    if (/(?:\.kiln-|(?:^|[\s>+~,])(?:button|input|select|textarea|table|dialog|form|a)(?![\w-])|\[data-kiln-)/i.test(selector)) {
      push('error', 'shared-style-override', line, '不要覆盖公共控件或通用元素，查 docs/phase-4/registry.md。', { selector });
      continue;
    }
    if (properties.some(prop => /^(?:margin|padding|gap|border-radius|font-size|box-shadow)(?:-[\w-]+)?\s*:[^;]*\d+px\b/i.test(prop))) {
      push('warn', 'hardcoded-ui-size', line, '布局、圆角和字号请使用同版 Token。', { selector });
    }
    const control = /(?:^|[. _-])(?:btn|button|modal|badge|drawer|input|card|table|toast|sidebar|select|dropdown)(?:$|[^a-z0-9])/i.test(selector);
    const rule = control ? 'possible-ui-duplicate' : 'private-style';
    push('warn', rule, line, control ? '疑似重造通用控件，先查选型表并复核。' : '复核私有样式的用途和作用域，见 docs/phase-4/feedback.md。',
      { selector, sha256: digest(match[0].trim()) });
  }
  if (/@(?:import|layer|media|supports|container|keyframes)\b|[{}][^{}]*\{[^{}]*\{|&[.:#]/.test(clean)) {
    gap('嵌套规则或外部样式需补查上下文');
  }
}

// An exception is a review receipt for one isolated rule, never a file or class waiver.
export function applyReviews(base, identity, findings) {
  const file = path.join(base, '.kiln/private-styles.json');
  const exceptions = [];
  if (!fs.existsSync(file)) return exceptions;
  let entries;
  try { entries = read(file); } catch { entries = null; }
  const reject = (message, index) => findings.push({
    severity: 'error', rule: 'invalid-review', file: '.kiln/private-styles.json', line: 1, message, index,
  });
  if (!Array.isArray(entries)) {
    reject('登记文件必须为 JSON 数组。');
    return exceptions;
  }
  const ids = new Set();
  entries.forEach((item, index) => {
    const keys = ['id', 'owner', 'purpose', 'exit', 'scope', 'selector', 'file', 'reviewBy', 'sha256'];
    const valid = item && keys.every(k => typeof item[k] === 'string' && item[k].trim())
      && ['domain', 'temporary'].includes(item.kind) && !ids.has(item.id)
      && identity.verified && item.buildId === identity.installed.buildId && item.host === identity.host
      && /^\d{4}-\d{2}-\d{2}$/.test(item.reviewBy) && Date.parse(item.reviewBy + 'T23:59:59Z') >= Date.now()
      && new Date(item.reviewBy).toISOString().startsWith(item.reviewBy)
      && /^\.[a-z][\w-]+$/.test(item.scope) && !item.scope.startsWith('.kiln-')
      && item.selector.startsWith(item.scope + ' ') && /^\.[\w-]+(?: \.[\w-]+)+$/.test(item.selector)
      && item.file.endsWith('.css') && Number.isInteger(item.line);
    const matches = valid ? findings.filter(f => f.rule === 'private-style'
      && ['file', 'selector', 'line', 'sha256'].every(k => f[k] === item[k])) : [];
    if (matches.length !== 1) {
      reject('登记项 ' + (index + 1) + ' 缺字段、过期、重复、跨版本或未精确匹配私有规则，请重新评审。', index);
      return;
    }
    ids.add(item.id);
    findings.splice(findings.indexOf(matches[0]), 1);
    exceptions.push({ ...matches[0], severity: 'exception', review: item });
  });
  return exceptions;
}
