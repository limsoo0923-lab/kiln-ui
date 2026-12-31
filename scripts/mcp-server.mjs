#!/usr/bin/env node
// Zero-dependency stdio MCP server exposing Kiln UI spec lookup, diagnostics, and static audit.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lookupSpec, listSpecTopics, getRegistryGuide, getReferenceDoc } from './spec-lookup.mjs';
import { lookupTemplate, listTemplates } from './template-lookup.mjs';
import { inspectProject } from './init-project.mjs';
import { auditPlugin, fixAuditFindings } from './audit-plugin.mjs';

let verifyRuntimeFn = null;
try {
  const mod = await import('./verify-runtime.mjs');
  if (typeof mod.verifyRuntime === 'function') verifyRuntimeFn = mod.verifyRuntime;
} catch {
  verifyRuntimeFn = null;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function getVersion(kilnRoot = rootDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(kilnRoot, 'dist/manifest.json'), 'utf8')).version;
  } catch {
    return '0.0.0';
  }
}

export const MCP_TOOLS = [
  {
    name: 'kiln_spec',
    description: 'Look up concise Kiln UI SPEC.md slices, registry.md decision rows, classes, attributes, JS methods, and icons for a component or intent (English or Chinese), or return the component selection registry matrix, WordPress KilnAssets helper template, or private-styles feedback contract.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Component name, class, method, icon, or scenario keyword (e.g. "drawer", "table", "aiStream", "抽屉"). Omit when registry, wpHelper, or feedback is true.' },
        registry: { type: 'boolean', description: 'When true, return the component decision matrix, 43 confused variants, and capability boundaries from docs/ai/registry.md.' },
        full: { type: 'boolean', description: 'When used with registry: true, include the intermediate SPEC line-range index tables as well.' },
        wpHelper: { type: 'boolean', description: 'When true, return the canonical WordPress includes/KilnAssets.php helper template (docs/wp-helper.php).' },
        feedback: { type: 'boolean', description: 'When true, return the .kiln/private-styles.json 13-field schema and gap feedback rules (docs/ai/feedback.md).' },
        maxSlices: { type: 'integer', minimum: 1, maximum: 10, description: 'Maximum number of SPEC.md slices to return (default 3).' },
        compact: { type: 'boolean', description: 'Return compact slices with heading, first fenced code block, and up to 3 bullet points (or first 18 lines when no code block exists).' },
        maxChars: { type: 'integer', minimum: 400, description: 'Maximum total characters across returned SPEC slices or reference docs; safely closes fenced code blocks when truncating (0 disables).' },
      },
    },
  },
  {
    name: 'kiln_list_topics',
    description: 'List all section headings and line ranges in docs/SPEC.md for targeted lookup.',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'kiln_check',
    description: 'Read-only diagnostic of a target Web Admin or WordPress plugin directory: install state, version/buildId, duplicate assets, WP helper drift, and stale private-styles.',
    inputSchema: {
      type: 'object',
      properties: {
        targetDir: { type: 'string', description: 'Path to the consuming project root directory.' },
        host: { type: 'string', enum: ['web', 'wp'], description: 'Target host type.' },
        assetsDir: { type: 'string', description: 'Optional custom relative path to installed Kiln UI assets (default assets/kiln-ui).' },
      },
      required: ['targetDir', 'host'],
    },
  },
  {
    name: 'kiln_audit',
    description: 'Run Kiln UI strict static audit on one or more admin directories/files. Returns structured findings with self-healing hints, fuzzy candidates, and SPEC line references.',
    inputSchema: {
      type: 'object',
      properties: {
        targets: {
          type: 'array',
          items: { type: 'string' },
          minItems: 1,
          description: 'Target admin directories or files to audit.',
        },
        host: { type: 'string', enum: ['web', 'wp'], description: 'Target host type.' },
        assets: { type: 'string', description: 'Optional path to installed assets/kiln-ui directory.' },
        exclude: { type: 'array', items: { type: 'string' }, description: 'Optional exclude patterns.' },
        config: { type: 'string', description: 'Optional path to .kiln/audit.json.' },
        expect: { type: 'array', items: { type: 'string' }, description: 'Optional relative files that must be scanned.' },
        strict: { type: 'boolean', description: 'Treat warnings as review failures.' },
        allowVersionMismatch: { type: 'boolean', description: 'Scan source files even when installed assets are from an older Kiln UI release (for read-only cross-version inspections).' },
        lang: { type: 'string', enum: ['en', 'zh'], description: 'Report language (default en, or KILN_LANG).' },
        fixPreview: { type: 'boolean', description: 'Return deterministic dry-run fix patches without modifying files.' },
      },
      required: ['targets', 'host'],
    },
  },
  {
    name: 'kiln_template',
    description: 'List all 12 official Kiln UI page templates or retrieve a cleaned, demo-free HTML starter (or compact skeleton) for Web Admin or WordPress.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Template id, alias, or scenario keyword (e.g. "dashboard", "orders", "订单", "settings"). Omit when list is true.' },
        list: { type: 'boolean', description: 'When true, list all 12 official templates with metadata.' },
        host: { type: 'string', enum: ['web', 'wp'], description: 'Target host shell and asset loading order (default web).' },
        skeletonOnly: { type: 'boolean', description: 'Return a compact DOM skeleton summary with repetitive sample rows collapsed.' },
        section: { type: 'string', description: 'Optional focused section with balanced HTML tags: header, filters, table, form, drawer, or modal (aliases supported).' },
        maxChars: { type: 'integer', minimum: 400, description: 'Maximum characters for returned HTML; trims on line boundaries and suggests --section (0 disables).' },
      },
    },
  },
  {
    name: 'kiln_verify',
    description: 'Run Kiln UI pre-delivery runtime contract verification (DOM shell, nested forms, modal/drawer dead links, duplicate IDs, a11y labels, WP asset order, same-origin sprites).',
    inputSchema: {
      type: 'object',
      properties: {
        targets: {
          type: 'array',
          items: { type: 'string' },
          minItems: 1,
          description: 'Target admin directories or files to verify.',
        },
        host: { type: 'string', enum: ['web', 'wp'], description: 'Target host type (default web).' },
        exclude: { type: 'array', items: { type: 'string' }, description: 'Optional exclude patterns (also honors .kiln/audit.json automatically).' },
        config: { type: 'string', description: 'Optional path to .kiln/audit.json.' },
        strict: { type: 'boolean', description: 'Fail on warnings in addition to errors.' },
        lang: { type: 'string', enum: ['en', 'zh'], description: 'Report language (default en, or KILN_LANG).' },
      },
      required: ['targets'],
    },
  },
];

function toolSuccess(payload) {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    isError: false,
  };
}

function toolError(err) {
  return {
    content: [{ type: 'text', text: err instanceof Error ? err.message : String(err) }],
    isError: true,
  };
}

function callTool(name, args, kilnRoot) {
  const params = args && typeof args === 'object' ? args : {};
  if (name === 'kiln_spec') {
    const docModes = [
      params.registry && 'registry',
      params.wpHelper && 'wpHelper',
      params.feedback && 'feedback',
    ].filter(Boolean);
    if (docModes.length > 1) {
      return toolError(`Parameters ${docModes.join(', ')} are mutually exclusive.`);
    }
    if (params.full && !params.registry) {
      return toolError('Parameter "full" is only valid when "registry" is true.');
    }
    if (docModes.length === 1) {
      if (typeof params.query === 'string' && params.query.trim()) {
        return toolError(`Provide either "query" or "${docModes[0]}: true", not both.`);
      }
      if (params.compact || params.maxSlices !== undefined) {
        return toolError(`Parameters "compact" and "maxSlices" are only valid with "query", not "${docModes[0]}".`);
      }
      if (params.registry) {
        return toolSuccess(getRegistryGuide(kilnRoot, {
          full: Boolean(params.full),
          maxChars: params.maxChars,
        }));
      }
      return toolSuccess(getReferenceDoc(params.wpHelper ? 'wp-helper' : 'feedback', kilnRoot, {
        maxChars: params.maxChars,
      }));
    }
    if (typeof params.query !== 'string' || !params.query.trim()) {
      return toolError('Parameter "query" must be a non-empty string.');
    }
    return toolSuccess(lookupSpec(params.query, {
      kilnRoot,
      maxSlices: params.maxSlices,
      compact: Boolean(params.compact),
      maxChars: params.maxChars,
    }));
  }
  if (name === 'kiln_list_topics') {
    return toolSuccess(listSpecTopics(kilnRoot));
  }
  if (name === 'kiln_check') {
    if (typeof params.targetDir !== 'string' || !params.targetDir.trim()) {
      return toolError('Parameter "targetDir" must be a non-empty string.');
    }
    if (!['web', 'wp'].includes(params.host)) {
      return toolError('Parameter "host" must be "web" or "wp".');
    }
    return toolSuccess(inspectProject(params.targetDir, { host: params.host, assetsDir: params.assetsDir }));
  }
  if (name === 'kiln_audit') {
    if (!Array.isArray(params.targets) || !params.targets.length || !params.targets.every(t => typeof t === 'string' && t.trim())) {
      return toolError('Parameter "targets" must be a non-empty array of strings.');
    }
    if (!['web', 'wp'].includes(params.host)) {
      return toolError('Parameter "host" must be "web" or "wp".');
    }
    if (params.lang !== undefined && !['en', 'zh'].includes(params.lang)) {
      return toolError('Parameter "lang" must be "en" or "zh".');
    }
    const strict = Boolean(params.strict);
    const auditArgs = {
      kilnRoot,
      host: params.host,
      assets: params.assets,
      exclude: Array.isArray(params.exclude) ? params.exclude : undefined,
      config: params.config,
      expect: Array.isArray(params.expect) ? params.expect : undefined,
      allowVersionMismatch: Boolean(params.allowVersionMismatch),
      strict,
      ...(params.lang ? { lang: params.lang } : {}),
    };
    if (params.fixPreview === true) {
      const { fixes, ...report } = fixAuditFindings(params.targets, { ...auditArgs, dryRun: true });
      const passed = !report.gaps?.length && !report.errors?.length && (!strict || !report.warnings?.length);
      return toolSuccess({
        ...report,
        strict,
        passed,
        fixPreview: {
          fixableCount: fixes.fixableCount,
          edits: fixes.edits,
          skipped: fixes.skipped,
        },
      });
    }
    const report = auditPlugin(params.targets, auditArgs);
    const passed = !report.gaps?.length && !report.errors?.length && (!strict || !report.warnings?.length);
    return toolSuccess({ ...report, strict, passed });
  }
  if (name === 'kiln_template') {
    if (params.list) {
      if ((typeof params.query === 'string' && params.query.trim()) || params.section || params.skeletonOnly || params.maxChars) {
        return toolError('Parameter "list: true" cannot be combined with "query", "section", "skeletonOnly", or "maxChars".');
      }
      return toolSuccess(listTemplates(kilnRoot));
    }
    if (typeof params.query !== 'string' || !params.query.trim()) {
      return toolError('Parameter "query" must be a non-empty string unless "list" is true.');
    }
    if (params.host !== undefined && !['web', 'wp'].includes(params.host)) {
      return toolError('Parameter "host" must be "web" or "wp".');
    }
    return toolSuccess(lookupTemplate(params.query, {
      kilnRoot,
      host: params.host || 'web',
      skeletonOnly: Boolean(params.skeletonOnly),
      section: params.section,
      maxChars: params.maxChars,
    }));
  }
  if (name === 'kiln_verify') {
    if (!Array.isArray(params.targets) || !params.targets.length || !params.targets.every(t => typeof t === 'string' && t.trim())) {
      return toolError('Parameter "targets" must be a non-empty array of strings.');
    }
    if (params.host !== undefined && !['web', 'wp'].includes(params.host)) {
      return toolError('Parameter "host" must be "web" or "wp".');
    }
    if (params.lang !== undefined && !['en', 'zh'].includes(params.lang)) {
      return toolError('Parameter "lang" must be "en" or "zh".');
    }
    if (!verifyRuntimeFn) {
      return toolError('Runtime verifier (scripts/verify-runtime.mjs) is not available in this checkout.');
    }
    return toolSuccess(verifyRuntimeFn(params.targets, {
      host: params.host || 'web',
      exclude: Array.isArray(params.exclude) ? params.exclude : undefined,
      config: params.config,
      strict: Boolean(params.strict),
      ...(params.lang ? { lang: params.lang } : {}),
    }));
  }
  return toolError(`Unknown tool: ${name}`);
}

export function handleRpcMessage(msg, options = {}) {
  const kilnRoot = options.kilnRoot || rootDir;
  if (!msg || typeof msg !== 'object') {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } };
  }
  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined;
  const { id, method, params } = msg;

  // Notifications carry no id and expect no response.
  if (!hasId) {
    return null;
  }

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: params?.protocolVersion || '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: {
          name: 'kiln-ui',
          version: getVersion(kilnRoot),
        },
      },
    };
  }
  if (method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }
  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } };
  }
  if (method === 'tools/call') {
    try {
      const result = callTool(params?.name, params?.arguments, kilnRoot);
      return { jsonrpc: '2.0', id, result };
    } catch (err) {
      return { jsonrpc: '2.0', id, result: toolError(err) };
    }
  }
  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

export function startMcpServer(options = {}) {
  const input = options.input || process.stdin;
  const output = options.output || process.stdout;
  const kilnRoot = options.kilnRoot || rootDir;

  let buffer = Buffer.alloc(0);
  let framing = 'ndjson'; // Auto-detects 'content-length' when headers appear

  function send(response) {
    if (!response) return;
    const json = JSON.stringify(response);
    if (framing === 'content-length') {
      const body = Buffer.from(json, 'utf8');
      output.write(`Content-Length: ${body.length}\r\n\r\n`);
      output.write(body);
    } else {
      output.write(json + '\n');
    }
  }

  function processRawMessage(rawText) {
    let msg;
    try {
      msg = JSON.parse(rawText);
    } catch {
      send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
      return;
    }
    const response = handleRpcMessage(msg, { kilnRoot });
    if (response) send(response);
  }

  function drain() {
    while (buffer.length > 0) {
      const preview = buffer.toString('utf8', 0, Math.min(buffer.length, 32));
      if (/^Content-Length:/i.test(preview.trimStart())) {
        framing = 'content-length';
        const headerEnd = buffer.indexOf('\r\n\r\n');
        const altEnd = headerEnd === -1 ? buffer.indexOf('\n\n') : -1;
        const sepIdx = headerEnd !== -1 ? headerEnd : altEnd;
        const sepLen = headerEnd !== -1 ? 4 : 2;
        if (sepIdx === -1) return;
        const headerText = buffer.toString('utf8', 0, sepIdx);
        const lenMatch = headerText.match(/Content-Length:\s*(\d+)/i);
        if (!lenMatch) {
          buffer = buffer.subarray(sepIdx + sepLen);
          send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Invalid Content-Length header' } });
          continue;
        }
        const length = Number(lenMatch[1]);
        if (buffer.length < sepIdx + sepLen + length) return;
        const payload = buffer.toString('utf8', sepIdx + sepLen, sepIdx + sepLen + length);
        buffer = buffer.subarray(sepIdx + sepLen + length);
        processRawMessage(payload);
      } else {
        const nl = buffer.indexOf('\n');
        if (nl === -1) return;
        const line = buffer.toString('utf8', 0, nl).trim();
        buffer = buffer.subarray(nl + 1);
        if (!line) continue;
        processRawMessage(line);
      }
    }
  }

  input.on('data', chunk => {
    buffer = Buffer.concat([buffer, Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8')]);
    drain();
  });
  input.on('end', () => {
    const trailing = buffer.toString('utf8').trim();
    if (trailing && framing === 'ndjson') {
      buffer = Buffer.alloc(0);
      processRawMessage(trailing);
    }
  });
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
  startMcpServer();
}
