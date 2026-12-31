#!/usr/bin/env node
// On-demand SPEC.md slice lookup and symbol discovery for AI agents (zero dependencies).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const SYNONYMS = new Map([
  ['抽屉', 'drawer'],
  ['侧滑', 'drawer'],
  ['弹窗', 'modal'],
  ['对话框', 'modal'],
  ['确认', 'confirm'],
  ['确认框', 'popconfirm confirm'],
  ['气泡确认', 'popconfirm'],
  ['表格', 'table adaptive'],
  ['对比表', 'table compare'],
  ['列表', 'table card-list'],
  ['表单', 'input form'],
  ['输入', 'input'],
  ['图标', 'icon sprite'],
  ['上传', 'dropzone media'],
  ['图片', 'media gallery'],
  ['图库', 'gallery lightbox'],
  ['日期', 'date range date-picker'],
  ['单日期', 'date-picker date'],
  ['日期时间', 'date-picker time'],
  ['时间', 'date-picker time'],
  ['树', 'tree'],
  ['树形', 'tree'],
  ['权限树', 'tree'],
  ['分类树', 'tree'],
  ['打印', 'print no-print'],
  ['导航', 'app shell header'],
  ['侧栏', 'app shell sidebar'],
  ['外壳', 'app shell'],
  ['面包屑', 'breadcrumb'],
  ['通知', 'notice toast'],
  ['提示', 'toast tooltip'],
  ['轻提示', 'toast'],
  ['横幅', 'notice'],
  ['结果页', 'result'],
  ['空状态', 'empty'],
  ['feedback', 'notice toast result popconfirm'],
  ['private-style', 'private-styles'],
  ['私有样式', 'private-styles'],
  ['水印', 'watermark'],
  ['流式', 'aistream ai'],
  ['揭幕', 'aistage ai'],
  ['极光', 'aistage ai'],
  ['加载', 'loading skeleton'],
  ['骨架', 'skeleton'],
  ['启动屏', 'loading screen'],
  ['进度', 'progress batch'],
  ['批量', 'batch bulk'],
  ['标签', 'tag input badge'],
  ['分页', 'pagination'],
  ['搜索', 'search combobox'],
  ['下拉', 'listbox dropdown combobox'],
  ['选择器', 'listbox combobox'],
  ['开关', 'switch'],
  ['单选', 'radio choice'],
  ['多选', 'checkbox'],
  ['分段', 'segmented'],
  ['验证码', 'otp'],
  ['滑块', 'slider'],
  ['数字', 'number'],
  ['步进', 'number stepper'],
  ['步骤', 'stepper'],
  ['向导', 'stepper'],
  ['工作台', 'workbench'],
  ['保存栏', 'save bar editor bar'],
  ['重复器', 'repeater'],
  ['颜色', 'color'],
  ['时间线', 'timeline'],
  ['代码块', 'code block'],
  ['日志', 'log'],
  ['对比', 'diff compare'],
  ['折叠', 'disclosure accordion'],
  ['命令面板', 'command'],
  ['快捷键', 'command'],
  ['按钮', 'button'],
  ['卡片', 'card'],
  ['统计', 'stat'],
  ['指标', 'stat'],
  ['登录', 'entry'],
  ['主题', 'brand accent token'],
  ['换肤', 'brand accent token'],
  ['令牌', 'token'],
  ['变量', 'token'],
  ['灯箱', 'lightbox'],
  ['手机预览', 'phone preview'],
  ['密钥', 'secret copyable'],
  ['复制', 'copyable copy'],
  ['浮层', 'popover tooltip'],
  ['徽章', 'badge status'],
  ['头像', 'avatar'],
  ['粘性', 'affix'],
  ['光束', 'border-beam'],
  ['选项卡', 'tabs'],
  ['页签', 'tabs'],
  ['滚动', 'scrollable modal'],
  ['长弹窗', 'scrollable modal'],
  ['模板', 'template'],
  ['骨架屏', 'skeleton'],
]);

function readText(kilnRoot, rel) {
  return fs.readFileSync(path.join(kilnRoot, rel), 'utf8');
}

function readIcons(kilnRoot, rel) {
  const full = path.join(kilnRoot, rel);
  if (!fs.existsSync(full)) return [];
  const svg = fs.readFileSync(full, 'utf8');
  return [...svg.matchAll(/<symbol\b[^>]*\bid="([a-z0-9-]+)"/g)].map(m => m[1]);
}

function sanitizeLocalMarkdownLinks(text) {
  return String(text || '').replace(/\[([^\]]+)\]\((?!https?:\/\/|mailto:)[^)\s]+\)/g, '$1');
}

function truncateTextByLines(text, maxChars, notice) {
  if (!maxChars || text.length <= maxChars) return { content: text, truncated: false };
  const budget = Math.max(0, maxChars - notice.length);
  const kept = [];
  let used = 0;
  for (const line of text.split('\n')) {
    const nextLen = used + (kept.length ? 1 : 0) + line.length;
    if (nextLen > budget) break;
    kept.push(line);
    used = nextLen;
  }
  const body = kept.length ? kept.join('\n') : text.slice(0, budget);
  return { content: (body + notice).slice(0, maxChars), truncated: true };
}

function parseSections(lines) {
  const rawHeadings = [];
  for (let i = 0; i < lines.length; i += 1) {
    const m = lines[i].match(/^(#{2,4})\s+(.+?)\s*$/);
    if (!m) continue;
    const level = m[1].length;
    const title = m[2];
    if (level === 2 && title.startsWith('AI Line-Range Quick Index')) continue;
    rawHeadings.push({ level, title, startLine: i + 1 });
  }
  const sections = [];
  for (let i = 0; i < rawHeadings.length; i += 1) {
    const curr = rawHeadings[i];
    let endLine = lines.length;
    for (let j = i + 1; j < rawHeadings.length; j += 1) {
      if (rawHeadings[j].level <= curr.level) {
        endLine = rawHeadings[j].startLine - 1;
        break;
      }
    }
    while (endLine > curr.startLine && !lines[endLine - 1].trim()) {
      endLine -= 1;
    }
    const next = rawHeadings[i + 1];
    const hasChildren = Boolean(next && next.level > curr.level);
    let ownEndLine = hasChildren ? Math.max(curr.startLine, next.startLine - 1) : endLine;
    while (ownEndLine > curr.startLine && !lines[ownEndLine - 1].trim()) {
      ownEndLine -= 1;
    }
    const slug = curr.title
      .toLowerCase()
      .replace(/`[^`]*`/g, s => s.slice(1, -1))
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    sections.push({
      id: slug || `section-${curr.startLine}`,
      level: curr.level,
      heading: curr.title,
      startLine: curr.startLine,
      endLine,
      ownEndLine,
      hasChildren,
      ref: `docs/SPEC.md#L${curr.startLine}-L${endLine}`,
    });
  }
  return sections;
}

export function listSpecTopics(kilnRoot = rootDir) {
  const lines = readText(kilnRoot, 'docs/SPEC.md').split('\n');
  return parseSections(lines).map(({ ownEndLine, hasChildren, ...rest }) => rest);
}

export function getRegistryGuide(kilnRoot = rootDir, options = {}) {
  const full = Boolean(options.full);
  const maxChars = normalizeMaxChars(options.maxChars);
  const manifest = JSON.parse(readText(kilnRoot, 'dist/manifest.json'));
  let text = readText(kilnRoot, 'docs/ai/registry.md').replace(/\r\n/g, '\n');

  if (!full) {
    const startCut = text.indexOf('\n## Layout, Navigation & Actions\n');
    const endCut = text.indexOf('\n## 43 Commonly Confused Variants\n');
    if (startCut > 0 && endCut > startCut) {
      const bridge = '\n> Note: Topic SPEC line-range index tables omitted for brevity; run `kiln-ui spec <keyword>` for exact contracts or `kiln-ui spec --registry --full` for the unabridged file.\n';
      text = text.slice(0, startCut) + bridge + text.slice(endCut);
    }
  }

  text = sanitizeLocalMarkdownLinks(text).trimEnd();
  const notice = `\n\n[Truncated to --max-chars=${maxChars}; omit --max-chars for full registry matrix]`;
  const res = truncateTextByLines(text, maxChars, notice);

  return {
    version: manifest.version,
    registry: true,
    full,
    maxChars: maxChars || null,
    truncated: res.truncated,
    content: res.content,
  };
}

export function getReferenceDoc(kind, kilnRoot = rootDir, options = {}) {
  const maxChars = normalizeMaxChars(options.maxChars);
  const manifest = JSON.parse(readText(kilnRoot, 'dist/manifest.json'));
  let file;
  let text;
  if (kind === 'wp-helper') {
    file = 'docs/wp-helper.php';
    text = readText(kilnRoot, file).replace(/\r\n/g, '\n').trimEnd();
  } else if (kind === 'feedback') {
    file = 'docs/ai/feedback.md';
    text = sanitizeLocalMarkdownLinks(readText(kilnRoot, file).replace(/\r\n/g, '\n')).trimEnd();
  } else {
    throw new Error(`Unknown reference doc kind "${kind}". Expected "wp-helper" or "feedback".`);
  }
  const notice = `\n\n[Truncated to --max-chars=${maxChars}; omit --max-chars for full ${file}]`;
  const res = truncateTextByLines(text, maxChars, notice);
  return {
    version: manifest.version,
    kind,
    file,
    maxChars: maxChars || null,
    truncated: res.truncated,
    content: res.content,
  };
}

function expandTerms(query) {
  const raw = String(query || '').trim();
  const baseTerms = new Set();
  const lower = raw.toLowerCase();
  const cleaned = lower.replace(/^\./, '');
  if (cleaned) baseTerms.add(cleaned);
  for (const part of cleaned.split(/[\s,;/|]+/)) {
    if (part) baseTerms.add(part);
    for (const sub of part.split(/[-_]+/)) {
      if (sub.length >= 2) baseTerms.add(sub);
    }
  }
  for (const [zh, en] of SYNONYMS.entries()) {
    if (raw.includes(zh)) {
      for (const word of en.split(/\s+/)) {
        if (word) baseTerms.add(word.toLowerCase());
      }
    }
  }
  // Split camelCase identifiers like aiStream -> ai, stream
  for (const token of raw.split(/[\s,;/|.]+/)) {
    if (/[a-z][A-Z]/.test(token)) {
      const split = token.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/\s+/);
      for (const part of split) {
        if (part.length >= 2) baseTerms.add(part);
      }
    }
  }
  const stop = new Set(['kiln', 'ui', 'data', 'the', 'and', 'for', 'with']);
  return [...baseTerms].filter(t => t && (t === cleaned || !stop.has(t)));
}

function scoreText(heading, body, terms, fullQuery) {
  const h = heading.toLowerCase();
  const b = body.toLowerCase();
  let score = 0;
  if (fullQuery && fullQuery.length >= 2) {
    if (h.includes(fullQuery)) score += 18;
    else if (b.includes(fullQuery)) score += 8;
  }
  for (const term of terms) {
    if (term.length < 2) continue;
    const isCodeToken = term.includes('-') || term.startsWith('data-') || term.includes('.');
    if (h.includes(term)) score += isCodeToken ? 14 : 10;
    const hits = b.split(term).length - 1;
    if (hits > 0) score += Math.min(isCodeToken ? 10 : 6, hits * (isCodeToken ? 3 : 2));
  }
  return score;
}

function parseRegistryRows(registryMd) {
  const rows = [];
  let section = '';
  for (const line of registryMd.split('\n')) {
    const h = line.match(/^#{2,3}\s+(.+?)\s*$/);
    if (h) {
      section = h[1];
      continue;
    }
    if (!line.startsWith('|') || /^\|[\s:|-]+\|$/.test(line.trim())) continue;
    if (/^\|\s*(?:Trigger Condition|Task & SPEC Range|Out-of-Scope Need|Decision Group)\b/.test(line)) continue;
    rows.push({ section, row: line.trim() });
  }
  return rows;
}

function matchList(list, terms, fullQuery, limit) {
  const hits = [];
  for (const item of list) {
    const low = item.toLowerCase();
    let score = 0;
    if (fullQuery && low === fullQuery) score += 20;
    else if (fullQuery && low.includes(fullQuery)) score += 10;
    for (const term of terms) {
      if (term.length < 2) continue;
      if (low === term) score += 12;
      else if (low.includes(term)) score += 4;
    }
    if (score > 0) hits.push({ item, score });
  }
  hits.sort((a, b) => b.score - a.score || a.item.length - b.item.length || a.item.localeCompare(b.item));
  return hits.slice(0, limit).map(x => x.item);
}

function normalizeMaxChars(raw) {
  if (raw === undefined || raw === null || raw === '' || raw === false || raw === 0 || raw === '0') {
    return 0;
  }
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 400) {
    throw new Error(`Invalid maxChars "${raw}". Expected an integer >= 400 (or 0 to disable).`);
  }
  return num;
}

function getFenceInfo(line) {
  const m = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
  if (!m) return null;
  return { marker: m[1], char: m[1][0], len: m[1].length, rest: m[2] };
}

function findUnclosedFence(text) {
  let open = null;
  for (const line of text.split('\n')) {
    const info = getFenceInfo(line);
    if (!info) continue;
    if (!open) {
      open = { char: info.char, len: info.len };
    } else if (info.char === open.char && info.len >= open.len && !info.rest.trim()) {
      open = null;
    }
  }
  return open;
}

function compactSliceContent(slice) {
  const lines = slice.content.split('\n');
  const headingLine = lines[0]?.startsWith('#') ? lines[0] : `${'#'.repeat(Math.max(2, slice.level || 4))} ${slice.heading}`;
  const bodyLines = lines[0]?.startsWith('#') ? lines.slice(1) : lines;

  let firstBlock = null;
  let open = null;
  let blockStart = -1;
  const bullets = [];

  for (let i = 0; i < bodyLines.length; i += 1) {
    const line = bodyLines[i];
    const fence = getFenceInfo(line);
    if (fence) {
      if (!open) {
        open = { char: fence.char, len: fence.len };
        blockStart = i;
      } else if (fence.char === open.char && fence.len >= open.len && !fence.rest.trim()) {
        if (!firstBlock) {
          firstBlock = bodyLines.slice(blockStart, i + 1);
        }
        open = null;
        blockStart = -1;
      }
      continue;
    }
    if (!open && bullets.length < 3 && /^(?:[-*]|\d+\.)\s+\S/.test(line.trim())) {
      bullets.push(line);
    }
  }

  let compacted;
  if (firstBlock) {
    const parts = [headingLine, '', ...firstBlock];
    if (bullets.length) parts.push('', ...bullets);
    compacted = parts.join('\n');
  } else {
    const kept = lines.slice(0, 18);
    compacted = kept.join('\n');
    const unclosed = findUnclosedFence(compacted);
    if (unclosed) {
      compacted += `\n${unclosed.char.repeat(unclosed.len)}`;
    }
  }

  const changed = compacted !== slice.content;
  if (changed && slice.ref) {
    compacted += `\n<!-- ... truncated; see ${slice.ref} -->`;
  }
  return { content: compacted, truncated: changed };
}

function truncateSliceToBudget(text, budget, ref) {
  if (text.length <= budget) {
    return { content: text, truncated: false };
  }
  const marker = `\n<!-- ... truncated; see ${ref} -->`;
  const lines = text.split('\n');

  const finalize = (candidate) => {
    const unclosed = findUnclosedFence(candidate);
    const closer = unclosed ? `\n${unclosed.char.repeat(unclosed.len)}` : '';
    return candidate + closer + marker;
  };

  let kept = [];
  for (let i = 0; i < lines.length; i += 1) {
    const nextCandidate = [...kept, lines[i]].join('\n');
    if (finalize(nextCandidate).length <= budget) {
      kept.push(lines[i]);
    } else {
      break;
    }
  }

  if (!kept.length) {
    const baseReserve = marker.length + 5; // reserve for potential "\n```"
    const room = Math.max(0, budget - baseReserve);
    let partial = lines[0].slice(0, room).trimEnd();
    let out = finalize(partial);
    while (out.length > budget && partial.length > 0) {
      partial = partial.slice(0, Math.max(0, partial.length - (out.length - budget)));
      out = finalize(partial);
    }
    return { content: out, truncated: true };
  }

  return { content: finalize(kept.join('\n')), truncated: true };
}

export function lookupSpec(query, options = {}) {
  const q = String(query || '').trim();
  if (!q) throw new Error('Query is required for lookupSpec.');
  const kilnRoot = options.kilnRoot || rootDir;
  const maxSlices = Math.max(1, Math.min(10, Number(options.maxSlices) || 3));
  const maxRegistry = Math.max(1, Math.min(20, Number(options.maxRegistry) || 10));
  const maxSymbols = Math.max(1, Math.min(50, Number(options.maxSymbols) || 24));
  const compact = Boolean(options.compact);
  const maxChars = normalizeMaxChars(options.maxChars);

  const manifest = JSON.parse(readText(kilnRoot, 'dist/manifest.json'));
  const policy = JSON.parse(readText(kilnRoot, 'docs/ai/public.json'));
  const specLines = readText(kilnRoot, 'docs/SPEC.md').split('\n');
  const registryMd = readText(kilnRoot, 'docs/ai/registry.md');
  const uiIcons = readIcons(kilnRoot, 'dist/icons/kiln-ui.svg');
  const brandIcons = readIcons(kilnRoot, 'dist/icons/kiln-brands.svg');

  const fullQuery = q.toLowerCase().replace(/^\./, '');
  const matchedTerms = expandTerms(q);
  const allSections = parseSections(specLines);

  // Prefer fine-grained level 4 slices; exclude empty umbrella headings whose body is just child sections.
  const candidateSections = allSections.filter(sec => !sec.hasChildren || sec.ownEndLine > sec.startLine);
  const scored = candidateSections.map(sec => {
    const sliceEnd = sec.ownEndLine;
    const rawContent = specLines.slice(sec.startLine - 1, sliceEnd).join('\n');
    const content = sanitizeLocalMarkdownLinks(rawContent);
    const baseScore = scoreText(sec.heading, content, matchedTerms, fullQuery);
    const granularityBonus = sec.level === 4 ? 3 : sec.level === 3 ? 1 : 0;
    const isVeryLarge = sliceEnd - sec.startLine > 180;
    const sizePenalty = isVeryLarge ? 2 : 0;
    return {
      ...sec,
      endLine: sliceEnd,
      ref: `docs/SPEC.md#L${sec.startLine}-L${sliceEnd}`,
      content,
      rawScore: baseScore,
      score: baseScore + (baseScore > 0 ? granularityBonus - sizePenalty : 0),
    };
  }).filter(sec => sec.rawScore > 0);

  scored.sort((a, b) => b.score - a.score || (a.endLine - a.startLine) - (b.endLine - b.startLine));

  // Avoid returning both a huge parent section and its own child slice
  const slices = [];
  for (const item of scored) {
    if (slices.length >= maxSlices) break;
    const overlaps = slices.some(
      picked => item.startLine <= picked.endLine && item.endLine >= picked.startLine
    );
    if (overlaps) continue;
    slices.push({
      heading: item.heading,
      level: item.level,
      startLine: item.startLine,
      endLine: item.endLine,
      ref: item.ref,
      content: item.content,
      truncated: false,
    });
  }

  if (/(?:private-styles?|feedback\.md|gap-\d)/i.test(fullQuery) && slices.length < maxSlices) {
    const fbLines = sanitizeLocalMarkdownLinks(readText(kilnRoot, 'docs/ai/feedback.md').replace(/\r\n/g, '\n')).trimEnd();
    const totalLines = fbLines.split('\n').length;
    slices.unshift({
      heading: 'Private Style Registry & Feedback Contract',
      level: 2,
      startLine: 1,
      endLine: totalLines,
      ref: `docs/ai/feedback.md#L1-L${totalLines}`,
      content: fbLines,
      truncated: false,
    });
    if (slices.length > maxSlices) slices.length = maxSlices;
  }

  let anyTruncated = false;
  if (compact) {
    for (const slice of slices) {
      const res = compactSliceContent(slice);
      slice.content = res.content;
      slice.truncated = res.truncated;
      if (res.truncated) anyTruncated = true;
    }
  }

  if (maxChars > 0 && slices.length > 0) {
    const totalLen = slices.reduce((sum, s) => sum + s.content.length, 0);
    if (totalLen > maxChars) {
      anyTruncated = true;
      const MIN_PER_SLICE = 220;
      const maxFit = Math.max(1, Math.floor(maxChars / MIN_PER_SLICE));
      if (slices.length > maxFit) {
        slices.length = maxFit;
      }
      let remaining = maxChars;
      for (let i = 0; i < slices.length; i += 1) {
        const left = slices.length - i;
        const budget = Math.floor(remaining / left);
        const slice = slices[i];
        const res = truncateSliceToBudget(slice.content, budget, slice.ref);
        slice.content = res.content;
        if (res.truncated) slice.truncated = true;
        remaining = Math.max(0, remaining - slice.content.length);
      }
    }
  }

  const registryRows = parseRegistryRows(registryMd)
    .map(entry => ({ ...entry, row: sanitizeLocalMarkdownLinks(entry.row) }))
    .map(entry => ({ ...entry, score: scoreText(entry.section, entry.row, matchedTerms, fullQuery) }))
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, maxRegistry)
    .map(({ section, row }) => ({ section, row }));

  if (/(?:wp-helper|kilnassets|kiln_ui_helper)/i.test(fullQuery)) {
    registryRows.unshift({
      section: 'WordPress Helper Template',
      row: 'Run `kiln-ui spec --wp-helper` (or MCP `kiln_spec({ wpHelper: true })`) to print the canonical `includes/KilnAssets.php` helper.',
    });
  }

  const classes = matchList([...policy.classes, ...policy.wpOnly], matchedTerms, fullQuery, maxSymbols);
  const attributes = matchList(policy.attributes, matchedTerms, fullQuery, maxSymbols);
  const methods = matchList(policy.methods, matchedTerms, fullQuery, maxSymbols);
  const icons = matchList(uiIcons, matchedTerms, fullQuery, maxSymbols);
  const matchedBrandIcons = matchList(brandIcons, matchedTerms, fullQuery, maxSymbols);

  return {
    version: manifest.version,
    query: q,
    compact,
    maxChars,
    truncated: anyTruncated,
    matchedTerms,
    slices,
    registryRows,
    classes,
    attributes,
    methods,
    icons,
    brandIcons: matchedBrandIcons,
  };
}

const usage = 'kiln-ui spec <query> [--max-slices <n>] [--compact] [--max-chars <n>] [--json] | kiln-ui spec --registry [--full] [--max-chars <n>] [--json] | kiln-ui spec --wp-helper|--feedback [--max-chars <n>] [--json] | kiln-ui spec --list [--json]';

function parseMaxSlices(raw) {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1 || num > 10) {
    throw new Error(`Invalid --max-slices "${raw}". Expected an integer between 1 and 10.`);
  }
  return num;
}

export function runSpecCli(argv = process.argv.slice(2)) {
  let list = false;
  let registry = false;
  let wpHelper = false;
  let feedback = false;
  let full = false;
  let json = false;
  let compact = false;
  let maxChars = 0;
  let maxSlices = 3;
  let maxSlicesExplicit = false;
  const terms = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '-h' || a === '--help') {
      console.log(usage);
      return;
    } else if (a === '--list') {
      list = true;
    } else if (a === '--registry') {
      registry = true;
    } else if (a === '--wp-helper') {
      wpHelper = true;
    } else if (a === '--feedback') {
      feedback = true;
    } else if (a === '--full') {
      full = true;
    } else if (a === '--json') {
      json = true;
    } else if (a === '--compact') {
      compact = true;
    } else if (a === '--max-chars') {
      const next = argv[++i];
      if (next === undefined) {
        throw new Error('Option --max-chars requires an integer >= 400.');
      }
      maxChars = normalizeMaxChars(next);
    } else if (a.startsWith('--max-chars=')) {
      maxChars = normalizeMaxChars(a.slice('--max-chars='.length));
    } else if (a === '--max-slices') {
      const next = argv[++i];
      if (next === undefined) {
        throw new Error('Option --max-slices requires an integer between 1 and 10.');
      }
      maxSlices = parseMaxSlices(next);
      maxSlicesExplicit = true;
    } else if (a.startsWith('--max-slices=')) {
      maxSlices = parseMaxSlices(a.slice('--max-slices='.length));
      maxSlicesExplicit = true;
    } else if (!a.startsWith('-')) {
      terms.push(a);
    } else {
      throw new Error(`Unknown option: ${a}\n${usage}`);
    }
  }
  const activeModes = [list && '--list', registry && '--registry', wpHelper && '--wp-helper', feedback && '--feedback'].filter(Boolean);
  if (activeModes.length > 1) {
    throw new Error(`Options ${activeModes.join(', ')} are mutually exclusive.`);
  }
  if (activeModes.length === 1 && terms.length > 0) {
    throw new Error(`Option ${activeModes[0]} cannot be combined with a search query.`);
  }
  if (full && !registry) {
    throw new Error('Option --full is only valid with --registry.');
  }
  if ((compact || maxSlicesExplicit) && activeModes.length > 0) {
    throw new Error(`Options --compact / --max-slices are only valid with a search query, not ${activeModes[0]}.`);
  }
  if (registry) {
    const guide = getRegistryGuide(rootDir, { full, maxChars });
    if (json) console.log(JSON.stringify(guide, null, 2));
    else console.log(guide.content);
    return;
  }
  if (wpHelper || feedback) {
    const doc = getReferenceDoc(wpHelper ? 'wp-helper' : 'feedback', rootDir, { maxChars });
    if (json) console.log(JSON.stringify(doc, null, 2));
    else console.log(doc.content);
    return;
  }
  if (list) {
    const topics = listSpecTopics();
    if (json) console.log(JSON.stringify(topics, null, 2));
    else {
      for (const t of topics) {
        const indent = '  '.repeat(Math.max(0, t.level - 2));
        console.log(`${indent}${t.heading}  [${t.ref}]`);
      }
    }
    return;
  }
  if (!terms.length) {
    throw new Error(usage);
  }
  const result = lookupSpec(terms.join(' '), { maxSlices, compact, maxChars });
  if (json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  console.log(`Kiln UI v${result.version} spec lookup: "${result.query}"`);
  if (!result.slices.length && !result.registryRows.length && !result.classes.length && !result.icons.length) {
    console.log('未找到匹配小节，请运行 kiln-ui spec --list 查看全部主题，或 kiln-ui template --list 查看 12 个页面模板。');
    return;
  }
  if (result.registryRows.length) {
    console.log('\n[选型建议 registry.md]');
    for (const r of result.registryRows.slice(0, 6)) {
      console.log(`- (${r.section}) ${r.row}`);
    }
  }
  if (result.classes.length) console.log(`\n[公开类名] ${result.classes.join(', ')}`);
  if (result.attributes.length) console.log(`[公开属性] ${result.attributes.join(', ')}`);
  if (result.methods.length) console.log(`[JS 方法] ${result.methods.map(m => `KilnUI.${m}`).join(', ')}`);
  if (result.icons.length) console.log(`[UI 图标] ${result.icons.join(', ')}`);
  if (result.brandIcons.length) console.log(`[品牌图标] ${result.brandIcons.join(', ')}`);
  for (const slice of result.slices) {
    console.log(`\n=== ${slice.heading} (${slice.ref})${slice.truncated ? ' [truncated]' : ''} ===`);
    console.log(slice.content);
  }
  if (result.truncated) {
    const refs = result.slices.map(s => s.ref).join(', ');
    console.log(`\n[已截断] 输出已启用精简/长度控制；完整规范范围：${refs}`);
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
  try {
    runSpecCli();
  } catch (err) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exitCode = 1;
  }
}
