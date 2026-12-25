#!/usr/bin/env node
// Zero-dependency stdio MCP server exposing Kiln UI spec lookup, diagnostics, and static audit.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lookupSpec, listSpecTopics } from './spec-lookup.mjs';
import { inspectProject } from './init-project.mjs';
import { auditPlugin } from './audit-plugin.mjs';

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
    description: 'Look up concise Kiln UI SPEC.md slices, registry.md decision rows, classes, attributes, JS methods, and icons for a component or intent (English or Chinese).',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Component name, class, method, icon, or scenario keyword (e.g. "drawer", "table", "aiStream", "抽屉").' },
        maxSlices: { type: 'integer', minimum: 1, maximum: 10, description: 'Maximum number of SPEC.md slices to return (default 3).' },
      },
      required: ['query'],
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
      },
      required: ['targets', 'host'],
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
    if (typeof params.query !== 'string' || !params.query.trim()) {
      return toolError('Parameter "query" must be a non-empty string.');
    }
    return toolSuccess(lookupSpec(params.query, { kilnRoot, maxSlices: params.maxSlices }));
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
    return toolSuccess(auditPlugin(params.targets, {
      kilnRoot,
      host: params.host,
      assets: params.assets,
      exclude: Array.isArray(params.exclude) ? params.exclude : undefined,
      config: params.config,
      expect: Array.isArray(params.expect) ? params.expect : undefined,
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

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startMcpServer();
}
