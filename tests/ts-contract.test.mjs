import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../', import.meta.url));
const dtsPath = path.join(repo, 'types/kiln-ui.d.ts');
const publicJsonPath = path.join(repo, 'docs/ai/public.json');

function stripCommentsAndStrings(src) {
  let out = '';
  let i = 0;
  const len = src.length;
  while (i < len) {
    const ch = src[i];
    const next = src[i + 1];
    if (ch === '/' && next === '/') {
      while (i < len && src[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < len && !(src[i] === '*' && src[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      i += 1;
      while (i < len) {
        if (src[i] === '\\') {
          i += 2;
          continue;
        }
        if (src[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      out += ' ';
      continue;
    }
    out += ch;
    i += 1;
  }
  return out;
}

function extractInterfaceBodies(cleaned) {
  const map = new Map();
  const re = /\binterface\s+([A-Za-z_]\w*)(?:<[^>]*>)?(?:\s+extends\s+[^{]+)?\s*\{/g;
  let m;
  while ((m = re.exec(cleaned)) !== null) {
    const name = m[1];
    const start = re.lastIndex;
    let depth = 1;
    let i = start;
    while (i < cleaned.length && depth > 0) {
      if (cleaned[i] === '{') depth += 1;
      else if (cleaned[i] === '}') depth -= 1;
      i += 1;
    }
    assert.equal(depth, 0, `Unclosed interface body for ${name}`);
    map.set(name, cleaned.slice(start, i - 1));
  }
  return map;
}

function checkDelimiterBalance(cleaned) {
  const counts = { brace: 0, paren: 0, angle: 0 };
  for (let i = 0; i < cleaned.length; i += 1) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];
    if (ch === '=' && next === '>') {
      i += 1;
      continue;
    }
    if (ch === '{') counts.brace += 1;
    else if (ch === '}') counts.brace -= 1;
    else if (ch === '(') counts.paren += 1;
    else if (ch === ')') counts.paren -= 1;
    else if (ch === '<') counts.angle += 1;
    else if (ch === '>') counts.angle -= 1;

    assert.ok(counts.brace >= 0, `Unexpected closing "}" near index ${i}`);
    assert.ok(counts.paren >= 0, `Unexpected closing ")" near index ${i}`);
    assert.ok(counts.angle >= 0, `Unexpected closing ">" near index ${i}`);
  }
  assert.equal(counts.brace, 0, `Unbalanced curly braces: delta=${counts.brace}`);
  assert.equal(counts.paren, 0, `Unbalanced parentheses: delta=${counts.paren}`);
  assert.equal(counts.angle, 0, `Unbalanced angle brackets: delta=${counts.angle}`);
}

test('types/kiln-ui.d.ts delimiters are balanced (comments/strings skipped)', () => {
  const raw = fs.readFileSync(dtsPath, 'utf8');
  const cleaned = stripCommentsAndStrings(raw);
  checkDelimiterBalance(cleaned);
});

test('types/kiln-ui.d.ts exports KilnUI interface and augments global Window', () => {
  const raw = fs.readFileSync(dtsPath, 'utf8');
  assert.match(raw, /\bexport\s+interface\s+KilnUI\s*\{/);
  assert.match(raw, /\bdeclare\s+global\s*\{/);
  const cleaned = stripCommentsAndStrings(raw);
  const interfaces = extractInterfaceBodies(cleaned);
  assert.ok(interfaces.has('KilnUI'), 'Missing KilnUI interface');
  assert.ok(interfaces.has('Window'), 'Missing Window interface augmentation');
  assert.match(interfaces.get('Window'), /\bKilnUI\s*:\s*KilnUI\s*;/);
});

test('types/kiln-ui.d.ts declares every method in docs/ai/public.json', () => {
  const raw = fs.readFileSync(dtsPath, 'utf8');
  const cleaned = stripCommentsAndStrings(raw);
  const interfaces = extractInterfaceBodies(cleaned);
  const kilnUiBody = interfaces.get('KilnUI');
  assert.ok(kilnUiBody, 'Missing KilnUI interface body');

  const publicJson = JSON.parse(fs.readFileSync(publicJsonPath, 'utf8'));
  assert.ok(Array.isArray(publicJson.methods) && publicJson.methods.length > 0);

  for (const methodPath of publicJson.methods) {
    const parts = methodPath.split('.');
    if (parts.length === 1) {
      const name = parts[0];
      const re = new RegExp(`\\b${name}\\s*(?:<[^>]*>)?\\s*\\(`);
      assert.match(kilnUiBody, re, `KilnUI is missing method declaration for "${methodPath}"`);
    } else if (parts.length === 2) {
      const [ns, method] = parts;
      const propMatch = kilnUiBody.match(new RegExp(`\\b${ns}\\s*:\\s*([A-Za-z_]\\w*)\\s*;`));
      assert.ok(propMatch, `KilnUI is missing namespace property "${ns}" for "${methodPath}"`);
      const apiName = propMatch[1];
      const apiBody = interfaces.get(apiName);
      assert.ok(apiBody, `Missing interface "${apiName}" referenced by KilnUI.${ns}`);
      const methodRe = new RegExp(`\\b${method}\\s*(?:<[^>]*>)?\\s*\\(`);
      assert.match(apiBody, methodRe, `Interface "${apiName}" is missing method "${method}" (for "${methodPath}")`);
    } else {
      assert.fail(`Unexpected nested method depth in public.json: "${methodPath}"`);
    }
  }
});

test('types/kiln-ui.d.ts ESM default and named exports match dist/esm/kiln-ui.mjs', () => {
  const dts = fs.readFileSync(dtsPath, 'utf8');
  assert.match(dts, /\bexport\s+default\s+[A-Za-z_]\w*\s*;/, 'Missing default export in types/kiln-ui.d.ts');

  const esmPath = path.join(repo, 'dist/esm/kiln-ui.mjs');
  const esm = fs.readFileSync(esmPath, 'utf8');
  const exportBlock = esm.match(/export\s+const\s*\{([^}]+)\}\s*=\s*KilnUI\s*;/);
  assert.ok(exportBlock, 'Missing named export block in dist/esm/kiln-ui.mjs');

  const names = exportBlock[1].split(',').map((s) => s.trim()).filter(Boolean);
  assert.ok(names.length >= 20, `Expected full named exports list, got ${names.length}`);
  for (const name of names) {
    assert.match(
      dts,
      new RegExp(`\\bexport\\s+declare\\s+const\\s+${name}\\s*:\\s*KilnUI\\['${name}'\\]\\s*;`),
      `types/kiln-ui.d.ts missing ESM named export declaration for "${name}"`,
    );
  }
});

function extractRawInterfaceBody(src, targetName) {
  const headerRe = new RegExp(`\\binterface\\s+${targetName}(?:<[^>]*>)?(?:\\s+extends\\s+[^{]+)?\\s*\\{`);
  const m = headerRe.exec(src);
  if (!m) return null;
  const start = m.index + m[0].length;
  let depth = 1;
  let i = start;
  const len = src.length;
  while (i < len && depth > 0) {
    const ch = src[i];
    const next = src[i + 1];
    if (ch === '/' && next === '/') {
      while (i < len && src[i] !== '\n') i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < len && !(src[i] === '*' && src[i + 1] === '/')) i += 1;
      i += 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      i += 1;
      while (i < len) {
        if (src[i] === '\\') {
          i += 2;
          continue;
        }
        if (src[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    i += 1;
  }
  assert.equal(depth, 0, `Unclosed interface body for ${targetName}`);
  return src.slice(start, i - 1);
}

test('types/kiln-ui.d.ts KilnCustomEventMap declares all core Kiln custom events', () => {
  const raw = fs.readFileSync(dtsPath, 'utf8');
  const body = extractRawInterfaceBody(raw, 'KilnCustomEventMap');
  assert.ok(body !== null, 'Missing interface KilnCustomEventMap in types/kiln-ui.d.ts');

  const requiredEvents = [
    'kiln:modal-open',
    'kiln:modal-close',
    'kiln:modal-before-close',
    'kiln:modal-discard',
    'kiln:tab-change',
    'kiln:dirty-change',
    'kiln:notice-dismiss',
    'kiln:tag-remove',
    'kiln:sort',
    'kiln:selection-change',
    'kiln:change',
    'kiln:ai-trigger',
    'kiln:tags-change',
    'kiln:repeater-change',
    'kiln:media-change',
    'kiln:media-pick',
    'kiln:gallery-change',
    'kiln:color-change',
    'kiln:date-range-change',
    'kiln:date-change',
    'kiln:command-select',
    'kiln:popconfirm-confirm',
    'kiln:popconfirm-cancel',
    'kiln:otp-change',
    'kiln:otp-complete',
    'kiln:tree-change',
    'kiln:tree-toggle',
    'kiln:tree-select',
  ];
  assert.equal(requiredEvents.length, 28);

  for (const eventName of requiredEvents) {
    const escaped = eventName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.match(
      body,
      new RegExp(`['"]${escaped}['"]\\s*:\\s*CustomEvent\\s*<`),
      `KilnCustomEventMap is missing CustomEvent entry for "${eventName}"`,
    );
  }

  assert.match(raw, /\binterface\s+DocumentEventMap\s+extends\s+KilnCustomEventMap\b/);
  assert.match(raw, /\binterface\s+HTMLElementEventMap\s+extends\s+KilnCustomEventMap\b/);
});
